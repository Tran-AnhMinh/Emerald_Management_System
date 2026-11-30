import {
  AccountStatus,
  ApartmentStatus,
  EndReason,
  FeeType,
  Gender,
  IncidentCancelReason,
  IncidentChannel,
  IncidentStatus,
  InvoiceDisplayStatus,
  InvoiceStatus,
  ResidencyRelation,
  ResidencyRole,
  VehicleStatus,
  VehicleType,
  VoidReason,
} from '../models/api.models';
import { HttpErrorResponse } from '@angular/common/http';

export function formatVnd(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return '0 đ';
  }
  return `${Math.round(amount).toLocaleString('vi-VN')} đ`;
}

export function formatMillionVnd(amount: number | null | undefined): string {
  if (!amount) return '0 đ';
  if (amount >= 1_000_000) {
    const millions = amount / 1_000_000;
    const formatted = Number.isInteger(millions)
      ? millions.toLocaleString('vi-VN')
      : millions.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 2 });
    return `${formatted} triệu đ`;
  }
  return formatVnd(amount);
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const datePart = value.slice(0, 10);
  const parts = datePart.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString('vi-VN');
}

export function formatShortDate(value: string | null | undefined): string {
  if (!value) return '—';
  const d = new Date(value);
  if (!Number.isNaN(d.getTime())) {
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    return `${dd}/${mm}`;
  }
  const parts = value.slice(0, 10).split('-');
  return parts.length === 3 ? `${parts[2]}/${parts[1]}` : value;
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
}

export function formatTimelineDate(value: string | null | undefined): string {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${dd}/${mm} ${hh}:${min}`;
}

export function todayIsoDate(): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function defaultDueDateForMonth(year: number, month: number): string {
  const mm = String(month).padStart(2, '0');
  const candidate = `${year}-${mm}-15`;
  const today = todayIsoDate();
  if (candidate >= today) {
    return candidate;
  }
  const d = new Date();
  d.setDate(d.getDate() + 10);
  const y2 = d.getFullYear();
  const m2 = String(d.getMonth() + 1).padStart(2, '0');
  const d2 = String(d.getDate()).padStart(2, '0');
  return `${y2}-${m2}-${d2}`;
}

export function generateTemporaryPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  let suffix = '';
  for (let i = 0; i < 5; i++) {
    suffix += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `Tam@${suffix}9`;
}

export const APARTMENT_STATUS_LABELS: Record<ApartmentStatus, string> = {
  OCCUPIED: 'Đang ở',
  VACANT: 'Trống',
  REPAIRING: 'Đang sửa chữa',
};

export const RESIDENCY_RELATION_LABELS: Record<ResidencyRelation, string> = {
  SPOUSE: 'Vợ / chồng',
  CHILD: 'Con',
  PARENT: 'Bố / mẹ',
  SIBLING: 'Anh / chị / em',
  OTHER: 'Khác',
};

export const END_REASON_LABELS: Record<EndReason, string> = {
  MOVED_OUT: 'Chuyển đi',
  MOVED_APARTMENT: 'Chuyển sang căn khác',
  OTHER: 'Khác',
};

export const GENDER_LABELS: Record<Gender, string> = {
  MALE: 'Nam',
  FEMALE: 'Nữ',
  OTHER: 'Khác',
};

export const ACCOUNT_STATUS_LABELS: Record<AccountStatus, string> = {
  ACTIVE: 'Hoạt động',
  LOCKED: 'Đã khóa',
  NONE: 'Không có',
};

export const VEHICLE_TYPE_LABELS: Record<VehicleType, string> = {
  MOTORBIKE: 'Xe máy',
  CAR: 'Ô tô',
};

export const VEHICLE_STATUS_LABELS: Record<VehicleStatus, string> = {
  ACTIVE: 'Đang gửi',
  REVOKED: 'Đã thu hồi',
};

export const FEE_TYPE_LABELS: Record<FeeType, string> = {
  MANAGEMENT: 'Phí quản lý',
  SERVICE: 'Phí dịch vụ',
  PARKING_MOTORBIKE: 'Phí gửi xe máy',
  PARKING_CAR: 'Phí gửi ô tô',
};

export const INVOICE_STATUS_LABELS: Record<InvoiceDisplayStatus | InvoiceStatus, string> = {
  PENDING: 'Chờ thanh toán',
  PAID: 'Đã thanh toán',
  OVERDUE: 'Quá hạn',
  VOID: 'Đã hủy',
};

export const VOID_REASON_LABELS: Record<VoidReason, string> = {
  WRONG_DATA: 'Sai số liệu',
  WRONG_APARTMENT: 'Phát hành nhầm căn',
  OTHER: 'Khác',
};

export const INCIDENT_STATUS_LABELS: Record<IncidentStatus, string> = {
  NEW: 'Mới',
  ACKNOWLEDGED: 'Đã tiếp nhận',
  IN_PROGRESS: 'Đang xử lý',
  CLOSED: 'Đã đóng',
  CANCELLED: 'Đã hủy',
};

export const INCIDENT_TIMELINE_LABELS: Record<IncidentStatus, string> = {
  NEW: 'Đã gửi',
  ACKNOWLEDGED: 'Đã tiếp nhận',
  IN_PROGRESS: 'Đang xử lý',
  CLOSED: 'Đã đóng',
  CANCELLED: 'Đã hủy',
};

export const INCIDENT_CHANNEL_LABELS: Record<IncidentChannel, string> = {
  PORTAL: 'gửi qua cổng cư dân',
  PHONE: 'BQL nhập hộ (điện thoại)',
  IN_PERSON: 'BQL nhập hộ (trực tiếp)',
  OTHER: 'BQL nhập hộ (khác)',
};

export const INCIDENT_CANCEL_REASON_LABELS: Record<IncidentCancelReason, string> = {
  MISTAKE: 'Gửi nhầm',
  DUPLICATE: 'Trùng yêu cầu',
  OUT_OF_SCOPE: 'Ngoài phạm vi Ban quản lý',
  OTHER: 'Khác',
};

export function formatRoleOrRelation(
  role: ResidencyRole | null | undefined,
  relation: ResidencyRelation | null | undefined
): string {
  if (role === 'HEAD') return 'Chủ hộ';
  if (relation && RESIDENCY_RELATION_LABELS[relation]) {
    return RESIDENCY_RELATION_LABELS[relation];
  }
  if (role === 'MEMBER') return 'Thành viên';
  return '—';
}

const ERROR_CODE_MESSAGES: Record<string, string> = {
  VALIDATION_ERROR: 'Dữ liệu nhập chưa hợp lệ, vui lòng kiểm tra lại.',
  INVALID_CREDENTIALS: 'Tên đăng nhập hoặc mật khẩu không đúng.',
  WRONG_CURRENT_PASSWORD: 'Mật khẩu hiện tại không đúng.',
  WEAK_PASSWORD: 'Mật khẩu quá yếu. Vui lòng dùng ít nhất 8 ký tự gồm chữ hoa, chữ thường, số và ký tự đặc biệt.',
  SAME_PASSWORD: 'Mật khẩu mới không được trùng mật khẩu hiện tại.',
  FILE_TYPE_NOT_ALLOWED: 'Định dạng ảnh không hợp lệ (chỉ nhận JPEG, PNG, WebP).',
  FILE_TOO_LARGE: 'Kích thước ảnh vượt quá giới hạn 5 MB.',
  TOO_MANY_FILES: 'Tối đa 5 ảnh đính kèm mỗi yêu cầu.',
  NO_ACTIVE_RESIDENCY: 'Tài khoản không còn thông tin cư trú đang hoạt động.',
  TOWER_NOT_FOUND: 'Không tìm thấy tòa nhà.',
  APARTMENT_NOT_FOUND: 'Không tìm thấy căn hộ.',
  RESIDENT_NOT_FOUND: 'Không tìm thấy hồ sơ cư dân.',
  RESIDENCY_NOT_FOUND: 'Không tìm thấy thông tin cư trú.',
  VEHICLE_NOT_FOUND: 'Không tìm thấy phương tiện.',
  INVOICE_NOT_FOUND: 'Không tìm thấy hóa đơn.',
  INCIDENT_NOT_FOUND: 'Không tìm thấy yêu cầu sự cố.',
  APARTMENT_CODE_DUPLICATED: 'Mã căn hộ đã tồn tại.',
  APARTMENT_ALREADY_HAS_HEAD: 'Căn hộ này đã có chủ hộ đang cư trú.',
  USERNAME_DUPLICATED: 'Tên đăng nhập đã tồn tại.',
  RESIDENT_ALREADY_RESIDING: 'Cư dân này đang cư trú tại một căn hộ khác.',
  APARTMENT_REPAIRING: 'Căn hộ đang sửa chữa, chưa thể thêm chủ hộ.',
  NO_ACCOUNT: 'Thành viên không có tài khoản đăng nhập.',
  ACCOUNT_LOCKED: 'Tài khoản đã bị khóa.',
  ACCOUNT_ALREADY_LOCKED: 'Tài khoản này đã bị khóa trước đó.',
  RESIDENCY_ALREADY_ENDED: 'Cư trú này đã được ghi nhận chuyển đi trước đó.',
  INVALID_END_DATE: 'Ngày chuyển đi không được nhỏ hơn ngày bắt đầu cư trú.',
  NEW_HEAD_REQUIRED: 'Vui lòng chọn chủ hộ mới trước khi ghi nhận chủ hộ cũ chuyển đi.',
  NEW_HEAD_INVALID: 'Chủ hộ mới phải là thành viên đang cư trú cùng căn hộ.',
  NEW_HEAD_ACCOUNT_REQUIRED: 'Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu cho chủ hộ mới.',
  VEHICLE_ACTION_REQUIRED: 'Vui lòng chọn hướng xử lý cho tất cả thẻ xe đang gửi của người chuyển đi.',
  TRANSFER_TARGET_INVALID: 'Người nhận thẻ xe phải là cư dân đang ở lại cùng căn hộ.',
  USER_NOT_IN_APARTMENT: 'Người sử dụng xe phải đang cư trú tại căn hộ này.',
  VEHICLE_QUOTA_EXCEEDED: 'Số lượng xe vượt quá hạn mức cho phép của căn hộ.',
  ISSUED_AT_IN_FUTURE: 'Ngày cấp thẻ không được ở tương lai.',
  PLATE_NUMBER_DUPLICATED: 'Biển số xe đã được đăng ký cho một thẻ xe đang hoạt động khác.',
  CARD_NUMBER_DUPLICATED: 'Mã số thẻ xe đã tồn tại.',
  VEHICLE_ALREADY_REVOKED: 'Thẻ xe này đã được thu hồi trước đó.',
  INVALID_REVOKED_DATE: 'Ngày thu hồi thẻ không hợp lệ.',
  PERIOD_ALREADY_EXISTS: 'Kỳ hóa đơn của tháng này đã được phát hành.',
  TARIFF_NOT_CONFIGURED: 'Biểu giá phí chưa được cấu hình đầy đủ.',
  INVALID_DUE_DATE: 'Hạn thanh toán không được nhỏ hơn ngày hôm nay.',
  INVOICE_NOT_PENDING: 'Chỉ thực hiện được với hóa đơn đang chờ thanh toán.',
  INVALID_PAID_DATE: 'Ngày thu không hợp lệ (không ở tương lai và không trước ngày phát hành).',
  VOID_NOTE_REQUIRED: 'Vui lòng nhập ghi chú khi chọn lý do hủy là Khác.',
  RECEIPT_NOT_AVAILABLE: 'Chỉ in được biên lai khi hóa đơn đã thanh toán.',
  INVOICE_VOID: 'Hóa đơn đã hủy, không thể in.',
  INVALID_STATUS_TRANSITION: 'Trạng thái yêu cầu đã thay đổi, không thể thực hiện thao tác này.',
  ASSIGNEE_REQUIRED: 'Vui lòng nhập tên người phụ trách.',
  COMPLETE_NOTE_REQUIRED: 'Vui lòng nhập ghi chú kết quả xử lý.',
  CANCEL_NOTE_REQUIRED: 'Vui lòng nhập ghi chú khi chọn lý do hủy là Khác.',
  REPORTER_REQUIRED: 'Vui lòng chọn hoặc nhập tên người báo.',
  REPORTER_NOT_IN_APARTMENT: 'Người báo không thuộc danh sách cư trú hiện tại của căn hộ.',
  IDENTITY_PROVIDER_ERROR: 'Không kết nối được dịch vụ xác thực (Keycloak). Vui lòng thử lại.',
  STORAGE_ERROR: 'Không thể lưu ảnh đính kèm lên kho lưu trữ. Vui lòng thử lại.',
};

export function extractApiErrorMessage(err: unknown, fallback = 'Đã xảy ra lỗi. Vui lòng thử lại.'): string {
  if (!err) return fallback;
  if (typeof err === 'string') return ERROR_CODE_MESSAGES[err] || err;

  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) {
      return 'Không thể kết nối máy chủ API. Vui lòng kiểm tra kết nối mạng hoặc dịch vụ backend.';
    }
    const body = err.error;
    if (body && typeof body === 'object') {
      // API doc format: { code: 'APARTMENT_CODE_DUPLICATED', message: '...', details: [...] }
      if (typeof body.code === 'string' && ERROR_CODE_MESSAGES[body.code]) {
        return ERROR_CODE_MESSAGES[body.code];
      }
      // Spring Boot GlobalExceptionHandler format: { message, systemMessage: ['CODE_OR_MSG'], code: 409 }
      if (Array.isArray(body.systemMessage) && body.systemMessage.length > 0) {
        const first = String(body.systemMessage[0]).trim();
        if (ERROR_CODE_MESSAGES[first]) {
          return ERROR_CODE_MESSAGES[first];
        }
        return body.systemMessage.join('; ');
      }
      if (Array.isArray(body.details) && body.details.length > 0) {
        return body.details.map((d: { field?: string; message?: string }) => d.message || d.field).join('; ');
      }
      if (typeof body.message === 'string' && body.message.trim() && !body.message.includes('System error')) {
        return ERROR_CODE_MESSAGES[body.message] || body.message;
      }
    }
    if (err.status === 401) return 'Thông tin đăng nhập không hợp lệ hoặc phiên làm việc đã hết hạn.';
    if (err.status === 403) return 'Bạn không có quyền thực hiện thao tác này.';
    if (err.status === 404) return 'Không tìm thấy dữ liệu yêu cầu.';
  }

  return fallback;
}
