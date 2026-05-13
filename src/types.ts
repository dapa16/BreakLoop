export enum ChallengeType {
  PUSH_UP = 'push_up',
  STRETCH = 'stretch',
  DRINK_WATER = 'drink_water'
}

export interface UserProfile {
  uid: string;
  username: string;
  email: string;
  avatarUrl?: string;
  borderId?: string;
  level: number;
  exp: number;
  createdAt: string;
}

export interface ChallengeLog {
  id: string;
  userId: string;
  type: ChallengeType;
  completedAt: string;
  expEarned: number;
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
    tenantId?: string | null;
  }
}
