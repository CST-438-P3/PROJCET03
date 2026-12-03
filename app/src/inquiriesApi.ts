import { api } from './api';
import { Page } from './types';

// These functions talk to the inquiry endpoints in openapi.yaml
// Every call goes through api(), which adds the user's login token for us.

/** One inquiry, the Inquiry schema. */
export interface Inquiry {
  id: number;
  postId: number;
  postName?: string;
  fromDisplayName?: string;
  fromEmail?: string;
  message: string;
  createdAt: string;
}

/** Longest message the API accepts, the same length as in openapi.yaml. */
export const MESSAGE_MAX_LENGTH = 1000;

/** Sends a message about a post to its shelter (POST /posts/{postId}/inquiries). */
export async function sendInquiry(postId: number, message: string): Promise<Inquiry> {
  return api<Inquiry>(`/posts/${postId}/inquiries`, {
    method: 'POST',
    body: JSON.stringify({ message }),
  });
}

/**
 * Gets one page of the inquiries the current user sent, newest first (GET /inquiries).
 * pageNumber starts at 0.
 */
export async function getMyInquiries(pageNumber = 0, pageSize = 20): Promise<Page<Inquiry>> {
  const query = new URLSearchParams({
    page: String(pageNumber),
    size: String(pageSize),
  });
  return api<Page<Inquiry>>(`/inquiries?${query.toString()}`);
}