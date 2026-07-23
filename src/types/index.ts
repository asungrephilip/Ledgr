export type User = {
  id: string;
  email: string;
  name: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type FinancialAccount = {
  id: string;
  userId: string;
  name: string;
  type: string;
  balance: number;
  currency: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export type Transaction = {
  id: string;
  userId: string;
  financialAccountId: string | null;
  categoryId: string | null;
  type: string;
  amount: number;
  description: string;
  date: Date;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type Category = {
  id: string;
  userId: string;
  name: string;
  type: string;
  color: string;
  icon: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type Budget = {
  id: string;
  userId: string;
  categoryId: string;
  amount: number;
  period: string;
  startDate: Date;
  endDate: Date;
  createdAt: Date;
  updatedAt: Date;
};

export type ApiResponse<T> = {
  success: boolean;
  data?: T;
  error?: string;
};
