import { buildPaginationMeta } from './pagination';

describe('buildPaginationMeta', () => {
  it('rounds totalPages up for a partial last page', () => {
    expect(buildPaginationMeta(45, 1, 20)).toEqual({
      page: 1,
      limit: 20,
      total: 45,
      totalPages: 3,
    });
  });

  it('handles an exact multiple', () => {
    expect(buildPaginationMeta(40, 2, 20)).toEqual({
      page: 2,
      limit: 20,
      total: 40,
      totalPages: 2,
    });
  });

  it('reports zero pages when there are no items', () => {
    expect(buildPaginationMeta(0, 1, 20)).toEqual({
      page: 1,
      limit: 20,
      total: 0,
      totalPages: 0,
    });
  });
});
