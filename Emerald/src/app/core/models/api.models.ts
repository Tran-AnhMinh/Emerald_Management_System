export type UserRole = 'MANAGER' | 'RESIDENT';

export type ApartmentStatus = 'OCCUPIED' | 'VACANT' | 'REPAIRING';
export type ResidencyRole = 'HEAD' | 'MEMBER';
export type ResidencyRelation = 'SPOUSE' | 'CHILD' | 'PARENT' | 'SIBLING' | 'OTHER';
export type EndReason = 'MOVED_OUT' | 'MOVED_APARTMENT' | 'OTHER';
export type Gender = 'MALE' | 'FEMALE' | 'OTHER';
export type AccountStatus = 'ACTIVE' | 'LOCKED' | 'NONE';
export type VehicleType = 'MOTORBIKE' | 'CAR';
export type VehicleStatus = 'ACTIVE' | 'REVOKED';
export type VehicleMoveOutAction = 'REVOKE' | 'TRANSFER';
export type FeeType = 'MANAGEMENT' | 'SERVICE' | 'PARKING_MOTORBIKE' | 'PARKING_CAR';
export type InvoiceStatus = 'PENDING' | 'PAID' | 'VOID';
export type InvoiceDisplayStatus = 'PENDING' | 'PAID' | 'VOID' | 'OVERDUE';
export type VoidReason = 'WRONG_DATA' | 'WRONG_APARTMENT' | 'OTHER';
export type IncidentStatus = 'NEW' | 'ACKNOWLEDGED' | 'IN_PROGRESS' | 'CLOSED' | 'CANCELLED';
export type IncidentChannel = 'PORTAL' | 'PHONE' | 'IN_PERSON' | 'OTHER';
export type IncidentCancelReason = 'MISTAKE' | 'DUPLICATE' | 'OUT_OF_SCOPE' | 'OTHER';

export interface BaseResponse<T> {
  meta?: {
    code: number;
    pageNumber?: number;
    pageSize?: number;
    total?: number;
    message?: string;
    errors?: FieldViolation[];
  };
  data: T;
}

export interface FieldViolation {
  field: string;
  message: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  pageNumber: number;
  pageSize: number;
}

// Auth & Me
export interface AuthTokensResponse {
  access_token: string;
  refresh_token: string;
  expires_in?: number;
  refresh_expires_in?: number;
  token_type?: string;
  scope?: string;
  session_state?: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
}

export interface MeResponse {
  role: UserRole;
  fullName: string;
  mustChangePassword: boolean;
  apartmentCode: string | null;
}

export interface TowerItem {
  id: string;
  code: string;
  name: string;
}

export interface TowerListResponse {
  items: TowerItem[];
}

// Dashboard
export interface DashboardResponse {
  period: {
    id: string;
    year: number;
    month: number;
  } | null;
  occupancy: {
    occupied: number;
    total: number;
    rate: number;
  };
  collection: {
    collectedAmount: number;
    totalAmount: number;
    rate: number;
  };
  overdueApartments: number;
  incidents: {
    needHandling: number;
    new?: number;
    newCount?: number;
    acknowledged: number;
    inProgress: number;
  };
  todo: {
    pendingInvoices: number;
    overdueInvoices: number;
    unacknowledgedIncidents: number;
  };
  latestIncidents: {
    id: string;
    title: string;
    area: string;
    apartmentCode: string;
    status: IncidentStatus;
    createdAt: string;
  }[];
  recentInvoices: {
    id: string;
    apartmentCode: string;
    recipientName: string;
    totalAmount: number;
    displayStatus: InvoiceDisplayStatus;
    dueDate: string;
  }[];
}

// Apartments
export interface ApartmentListItem {
  id: string;
  code: string;
  tower: TowerItem;
  floor: number;
  areaM2: number;
  status: ApartmentStatus;
  head: {
    residentId: string;
    fullName: string;
    phone: string | null;
  } | null;
  debtAmount: number;
  overdueInvoiceCount: number;
}

export interface ApartmentCreateRequest {
  towerId: string;
  code: string;
  floor: number;
  areaM2: number;
  bedrooms: number;
  bathrooms: number;
}

export interface ApartmentDetailResponse {
  id: string;
  code: string;
  tower: TowerItem;
  floor: number;
  areaM2: number;
  bedrooms: number;
  bathrooms: number;
  status: ApartmentStatus;
  serviceTierName: string | null;
  head: {
    residentId: string;
    fullName: string;
    phone: string | null;
    since: string;
  } | null;
  occupantCount: number;
  debt: {
    totalAmount: number;
    pendingInvoiceCount: number;
    overdueInvoiceCount: number;
    overdueAmount: number;
  };
  residencyHistory: {
    residencyId: string;
    resident: {
      id: string;
      fullName: string;
    };
    role: ResidencyRole;
    relation: ResidencyRelation | null;
    startDate: string;
    endDate: string | null;
    endReason: EndReason | null;
  }[];
}

export interface ApartmentResidencyItem {
  residencyId: string;
  resident: {
    id: string;
    fullName: string;
    birthDate: string | null;
    gender: Gender | null;
    phone: string | null;
    hasAccount: boolean;
  };
  role: ResidencyRole;
  relation: ResidencyRelation | null;
  startDate: string;
  endDate: string | null;
  endReason: EndReason | null;
}

export interface ApartmentResidenciesResponse {
  items: ApartmentResidencyItem[];
}

export interface VehicleQuota {
  type: VehicleType;
  max: number;
  used: number;
}

export interface VehicleItem {
  id: string;
  type: VehicleType;
  plateNumber: string;
  cardNumber: string;
  user: {
    id: string;
    fullName: string;
  };
  issuedAt: string;
  revokedAt: string | null;
  status: VehicleStatus;
}

export interface ApartmentVehiclesResponse {
  quotas: VehicleQuota[];
  parkingFee: {
    motorbike: { count: number; unitAmount: number | null; amount: number | null };
    car: { count: number; unitAmount: number | null; amount: number | null };
    totalAmount: number | null;
  };
  items: VehicleItem[];
}

export interface VehicleCreateRequest {
  type: VehicleType;
  plateNumber: string;
  cardNumber: string;
  userResidentId: string;
  issuedAt?: string | null;
}

export interface VehicleRevokeRequest {
  revokedAt?: string | null;
}

// Residents & Residencies
export interface ResidentListItem {
  id: string;
  fullName: string;
  phone: string | null;
  apartment: {
    id: string;
    code: string;
    towerCode: string;
    towerName: string;
  } | null;
  role: ResidencyRole | null;
  relation: ResidencyRelation | null;
  accountStatus: AccountStatus;
}

export interface ResidentDetailResponse {
  id: string;
  fullName: string;
  birthDate: string | null;
  gender: Gender | null;
  phone: string | null;
  email: string | null;
  nationalIdMasked: string | null;
  account: {
    userId: string;
    username: string;
    status: 'ACTIVE' | 'LOCKED';
    mustChangePassword: boolean;
    createdAt: string;
    lastLoginAt: string | null;
  } | null;
  currentResidency: {
    residencyId: string;
    apartment: {
      id: string;
      code: string;
      towerCode: string;
      towerName: string;
    };
    role: ResidencyRole;
    relation: ResidencyRelation | null;
    startDate: string;
    housemates: {
      id: string;
      fullName: string;
      relation: ResidencyRelation | null;
    }[];
  } | null;
  residencyHistory: {
    residencyId: string;
    apartment: {
      id: string;
      code: string;
      towerCode: string;
      towerName: string;
    };
    role: ResidencyRole;
    relation: ResidencyRelation | null;
    startDate: string;
    endDate: string | null;
    endReason: EndReason | null;
  }[];
}

export interface ResidentHeadCreateRequest {
  fullName: string;
  birthDate?: string | null;
  gender?: Gender | null;
  phone?: string | null;
  email?: string | null;
  nationalId?: string | null;
  apartmentId: string;
  startDate: string;
  username: string;
  temporaryPassword: string;
}

export interface ResidentHeadCreateResponse {
  residentId: string;
  residencyId: string;
  userId: string;
  username: string;
  apartmentId: string;
  apartmentStatus: ApartmentStatus;
}

export interface ResidentUpdateRequest {
  fullName: string;
  birthDate?: string | null;
  gender?: Gender | null;
  phone?: string | null;
  email?: string | null;
  nationalId?: string | null;
}

export interface ResidentPasswordResetResponse {
  userId: string;
  temporaryPassword: string;
  mustChangePassword: boolean;
}

export interface ResidencyMoveOutRequest {
  endDate: string;
  endReason: EndReason;
  newHead?: {
    residentId: string;
    username: string;
    temporaryPassword: string;
  } | null;
  vehicleActions?: {
    vehicleId: string;
    action: VehicleMoveOutAction;
    transferToResidentId?: string | null;
  }[];
}

export interface ResidencyMoveOutResponse {
  residencyId: string;
  resident: { id: string; fullName: string };
  endDate: string;
  endReason: EndReason;
  apartment: { id: string; code: string; status: ApartmentStatus };
  oldHeadAccountLocked: boolean;
  newHead: {
    residentId: string;
    residencyId: string;
    accountCreated: boolean;
    username: string;
  } | null;
  vehicleResults: {
    vehicleId: string;
    action: VehicleMoveOutAction;
    transferToResidentId: string | null;
  }[];
}

// Billing & Invoices
export interface BillingAvailableMonthsResponse {
  defaultMonth: { year: number; month: number } | null;
  items: { year: number; month: number; label: string }[];
}

export interface CurrentFeeTariffsResponse {
  asOf: string;
  management: { tariffId: string; amount: number } | null;
  serviceTiers: {
    tariffId: string;
    tierName: string;
    minAreaM2: number;
    maxAreaM2: number | null;
    amount: number;
  }[];
  parkingMotorbike: { tariffId: string; amount: number } | null;
  parkingCar: { tariffId: string; amount: number } | null;
  vehicleQuotas: { type: VehicleType; maxPerApartment: number }[];
}

export interface InvoiceLineItem {
  feeType: FeeType;
  description: string;
  quantity: number;
  unitAmount: number;
  amount: number;
}

export interface BillingPeriodPreviewResponse {
  year: number;
  month: number;
  invoiceCount: number;
  skippedVacantCount: number;
  totalAmount: number;
  warnings: { apartmentCode: string; code: string; message: string }[];
  apartments: PaginatedResponse<{
    apartmentId: string;
    code: string;
    towerCode: string;
    areaM2: number;
    serviceTierName: string | null;
    apartmentStatus: ApartmentStatus;
    recipientName: string;
    items: InvoiceLineItem[];
    totalAmount: number;
  }>;
}

export interface BillingPeriodIssueRequest {
  year: number;
  month: number;
  dueDate: string;
}

export interface BillingPeriodIssueResponse {
  periodId: string;
  year: number;
  month: number;
  dueDate: string;
  issuedInvoiceCount: number;
  skippedVacantCount: number;
  totalAmount: number;
  issuedAt: string;
  issuedBy: string;
}

export interface InvoiceListItem {
  id: string;
  period: { id: string; year: number; month: number };
  apartment: { id: string; code: string; towerCode: string };
  recipientName: string;
  totalAmount: number;
  dueDate: string;
  status: InvoiceStatus;
  displayStatus: InvoiceDisplayStatus;
  paidOn: string | null;
}

export interface InvoiceSummaryResponse {
  total: number;
  paid: number;
  pending: number;
  overdue: number;
  void?: number;
  voidCount?: number;
}

export interface InvoiceDetailResponse {
  id: string;
  period: { id: string; year: number; month: number };
  apartment: { id: string; code: string; towerCode: string; towerName: string };
  recipient?: { residentId: string | null; fullName: string };
  areaM2: number;
  serviceTierName: string | null;
  status: InvoiceStatus;
  displayStatus: InvoiceDisplayStatus;
  dueDate: string;
  issuedAt: string;
  items: InvoiceLineItem[];
  totalAmount: number;
  payment: {
    paidOn: string;
    receivedBy?: string;
    note: string | null;
  } | null;
  void?: {
    reason: VoidReason;
    note: string | null;
    voidedAt: string;
    voidedBy: string;
  } | null;
}

export interface InvoicePayRequest {
  paidOn: string;
  note?: string | null;
}

export interface InvoiceVoidRequest {
  reason: VoidReason;
  note?: string | null;
}

// Incidents
export interface IncidentListItem {
  id: string;
  title: string;
  area: string;
  tower: TowerItem;
  reporterName: string;
  reporterApartmentCode: string;
  channel: IncidentChannel;
  assigneeName: string | null;
  status: IncidentStatus;
  cancelReason: IncidentCancelReason | null;
  createdAt: string;
}

export interface IncidentSummaryResponse {
  total: number;
  new?: number;
  newCount?: number;
  acknowledged: number;
  inProgress: number;
  closed: number;
  cancelled: number;
}

export interface IncidentAttachment {
  id: string;
  fileName: string;
  url: string;
}

export interface IncidentTimelineItem {
  status: IncidentStatus;
  at: string;
  actorName?: string | null;
  assigneeName?: string | null;
  note?: string | null;
}

export interface IncidentDetailResponse {
  id: string;
  title: string;
  status: IncidentStatus;
  area: string;
  tower: TowerItem;
  apartment: { id: string; code: string };
  reporter: {
    residentId: string;
    fullName: string;
    relation: ResidencyRelation | null;
  } | null;
  reporterName?: string;
  reporterApartmentCode?: string;
  channel: IncidentChannel;
  assigneeName: string | null;
  description: string | null;
  attachments: IncidentAttachment[];
  timeline: IncidentTimelineItem[];
  resultNote: string | null;
  cancellation: {
    reason: IncidentCancelReason | null;
    note?: string | null;
    cancelledBy: 'MANAGER' | 'RESIDENT' | string;
    cancelledByName?: string | null;
    cancelledAt?: string | null;
  } | null;
  allowedActions: string[];
  createdAt: string;
}

// Resident Portal
export interface ResidentHomeResponse {
  resident: { fullName: string };
  apartment: { id: string; code: string; towerName: string };
  currentInvoice: {
    id: string;
    period: { year: number; month: number };
    totalAmount: number;
    dueDate: string;
    displayStatus: InvoiceDisplayStatus;
  } | null;
  openIncidents: {
    id: string;
    title: string;
    status: IncidentStatus;
  }[];
  recentInvoices: {
    id: string;
    period: { year: number; month: number };
    totalAmount: number;
    dueDate: string;
    displayStatus: InvoiceDisplayStatus;
  }[];
}

export interface ResidentProfileResponse {
  personal: {
    fullName: string;
    birthDate: string | null;
    phone: string | null;
    email: string | null;
    nationalIdMasked: string | null;
  };
  account: {
    username: string;
  };
  apartment: {
    id: string;
    code: string;
    towerName: string;
    floor: number;
    areaM2: number;
    bedrooms: number;
    bathrooms: number;
    residingSince: string;
  };
  housemates: {
    residentId: string;
    fullName: string;
    relation: ResidencyRelation;
    phone: string | null;
  }[];
  vehicles: {
    id: string;
    type: VehicleType;
    plateNumber: string;
    cardNumber: string;
  }[];
}

export interface HouseholdMemberCreateRequest {
  fullName: string;
  relation: ResidencyRelation;
  birthDate?: string | null;
  gender?: Gender | null;
  phone?: string | null;
  nationalId?: string | null;
}

export interface HouseholdMemberCreateResponse {
  residentId: string;
  residencyId: string;
  fullName: string;
  relation: ResidencyRelation;
  startDate: string;
}

export interface ResidentInvoiceListResponse extends PaginatedResponse<{
  id: string;
  period: { year: number; month: number };
  totalAmount: number;
  dueDate: string;
  displayStatus: InvoiceDisplayStatus;
  paidOn: string | null;
}> {
  outstanding: {
    invoiceCount: number;
    totalAmount: number;
    earliestDueDate: string;
    invoiceId: string;
  } | null;
}

export type ResidentInvoiceDetailResponse = Omit<InvoiceDetailResponse, 'recipient' | 'void'>;

export interface ResidentIncidentListItem {
  id: string;
  title: string;
  status: IncidentStatus;
  assigneeName: string | null;
  cancelReason: IncidentCancelReason | null;
  createdAt: string;
}

export interface ResidentIncidentDetailResponse {
  id: string;
  title: string;
  status: IncidentStatus;
  area: string;
  assigneeName: string | null;
  description: string | null;
  attachments: IncidentAttachment[];
  timeline: IncidentTimelineItem[];
  resultNote: string | null;
  cancellation: {
    reason: IncidentCancelReason | null;
    cancelledBy: 'MANAGER' | 'RESIDENT' | string;
  } | null;
  canCancel: boolean;
  createdAt: string;
}
