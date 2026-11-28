import { DomainError } from '@/lib/domain-error';

export const CategoryErrorCode = {
  NOT_FOUND: 'CATEGORY_NOT_FOUND',
  FORBIDDEN: 'CATEGORY_FORBIDDEN',
  INVALID_PARENT: 'CATEGORY_INVALID_PARENT',
  MISSING_INCOME_FLAG: 'CATEGORY_MISSING_INCOME_FLAG',
  HAS_SUBCATEGORIES: 'CATEGORY_HAS_SUBCATEGORIES',
  IN_USE_BY_RULES: 'CATEGORY_IN_USE_BY_RULES',
} as const;

export type CategoryErrorCode =
  (typeof CategoryErrorCode)[keyof typeof CategoryErrorCode];

const HTTP_STATUS: Record<CategoryErrorCode, number> = {
  [CategoryErrorCode.NOT_FOUND]: 404,
  [CategoryErrorCode.FORBIDDEN]: 403,
  [CategoryErrorCode.INVALID_PARENT]: 400,
  [CategoryErrorCode.MISSING_INCOME_FLAG]: 400,
  [CategoryErrorCode.HAS_SUBCATEGORIES]: 409,
  [CategoryErrorCode.IN_USE_BY_RULES]: 409,
};

const MESSAGES: Record<CategoryErrorCode, string> = {
  [CategoryErrorCode.NOT_FOUND]: 'Category not found',
  [CategoryErrorCode.FORBIDDEN]: 'You do not own this category',
  [CategoryErrorCode.INVALID_PARENT]:
    'Parent must be a top-level category owned by you',
  [CategoryErrorCode.MISSING_INCOME_FLAG]:
    'isIncome is required when creating a top-level category',
  [CategoryErrorCode.HAS_SUBCATEGORIES]:
    'Delete all subcategories before deleting this category',
  [CategoryErrorCode.IN_USE_BY_RULES]:
    'This subcategory is used by one or more categorization rules. Remove or update those rules before deleting it.',
};

export class CategoryError extends DomainError {
  readonly code: CategoryErrorCode;
  readonly httpStatus: number;

  constructor(code: CategoryErrorCode) {
    super(MESSAGES[code]);
    this.code = code;
    this.httpStatus = HTTP_STATUS[code];
  }
}
