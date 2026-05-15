export enum Category {
  Fodder = 'Fodder',
  Medical = 'Medical',
  Labor = 'Labor',
  Other = 'Other'
}

export interface Cow {
  id: string;
  name_tag: string;
  breed?: string;
  date_of_birth?: string;
  is_active: boolean;
  userId: string;
  createdAt: string;
}

export interface MilkSlip {
  id: string;
  date: string;
  liters: number;
  fat_percent: number;
  snf_percent: number;
  rate_per_liter: number;
  calculated_income: number;
  cow_id: string; // 'general' if not specific
  userId: string;
  createdAt: string;
}

export interface Expense {
  id: string;
  date: string;
  amount: number;
  category: Category;
  description?: string;
  cow_id?: string;
  userId: string;
  createdAt: string;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  }
}
