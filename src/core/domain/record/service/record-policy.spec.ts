import {
  EmptyRecordError,
  InvalidPhotoPathError,
} from '../error/record.error.js';
import { newPhotoPath, toRecordContent } from './record-policy.js';

const TREE = '11111111-1111-4111-8111-111111111111';
const ME = '22222222-2222-4222-8222-222222222222';
const OTHER = '33333333-3333-4333-8333-333333333333';

describe('toRecordContent', () => {
  it('사진·글이 둘 다 없거나 글이 공백뿐이면 거부한다', () => {
    expect(() =>
      toRecordContent({ body: null, photoPath: null }, TREE, ME),
    ).toThrow(EmptyRecordError);
    expect(() =>
      toRecordContent({ body: '   ', photoPath: null }, TREE, ME),
    ).toThrow(EmptyRecordError);
  });

  it('공백 글은 null 로 바꾸고 사진만 남긴다', () => {
    const photoPath = newPhotoPath(TREE, ME);
    expect(toRecordContent({ body: '  ', photoPath }, TREE, ME)).toEqual({
      body: null,
      photoPath,
    });
  });

  it('다른 사람·다른 트리의 사진 경로는 쓸 수 없다', () => {
    for (const path of [
      newPhotoPath(TREE, OTHER),
      newPhotoPath(OTHER, ME),
      `${TREE}/${ME}/../x.jpg`,
    ])
      expect(() =>
        toRecordContent({ body: '좋았다', photoPath: path }, TREE, ME),
      ).toThrow(InvalidPhotoPathError);
  });
});
