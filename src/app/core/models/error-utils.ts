// Copyright © Erickson Lopez. MIT License.
import { ApiError } from './models';

export interface HttpErrorLike {
  status: number;
  error?: unknown;
}

/**
 * Extracts a user-readable error message from ASP.NET Core ProblemDetails,
 * HttpValidationProblemDetails, or plain-string Result responses (NotFound / Conflict).
 */
export function extractApiErrorMessage(error: HttpErrorLike): string {
  const payload = error.error;

  if (typeof payload === 'string' && payload.trim().length > 0) {
    return payload;
  }

  if (payload && typeof payload === 'object') {
    const apiError = payload as Partial<ApiError>;

    if (apiError.detail && apiError.detail.trim().length > 0) {
      return apiError.detail;
    }

    if (apiError.errors && typeof apiError.errors === 'object') {
      const validationMessages = Object.values(apiError.errors)
        .flat()
        .filter((msg): msg is string => typeof msg === 'string' && msg.trim().length > 0);
      if (validationMessages.length > 0) {
        return validationMessages.join(' ');
      }
    }

    if (apiError.title && apiError.title.trim().length > 0) {
      return apiError.title;
    }
  }

  if (error.status === 0) {
    return 'Unable to reach the server. Check your connection.';
  }
  if (error.status === 403) {
    return 'You do not have permission to perform this action.';
  }
  if (error.status === 404) {
    return 'The requested resource was not found.';
  }
  if (error.status === 409) {
    return 'A conflict occurred while processing the request.';
  }

  return 'An unexpected error occurred.';
}
