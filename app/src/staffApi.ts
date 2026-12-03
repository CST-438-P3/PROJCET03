import { api } from './api';
import { Page, Post, PostInput, PostStatus, Shelter } from './types';

// Every call needs a signed-in user. The API checks that they are staff for the shelter (S7).

/** The shelters the signed-in user is staff for, sorted by name (GET /shelters/mine). */
export function listMyShelters(): Promise<Shelter[]> {
  return api<Shelter[]>('/shelters/mine');
}

/** Every post of one shelter with one status, newest first (GET /posts?shelterId=&status=). Asks 50 at a time. */
export async function listShelterPosts(shelterId: number, status: PostStatus): Promise<Post[]> {
  const posts: Post[] = [];
  for (let page = 0; ; page++) {
    const result = await api<Page<Post>>(`/posts?shelterId=${shelterId}&status=${status}&page=${page}&size=50`);
    posts.push(...result.content);
    // Stop on the last page, or on an empty one so a wrong totalPages can't loop forever
    if (page + 1 >= result.totalPages || result.content.length === 0) return posts;
  }
}

/** Creates a post for a shelter the user is staff for (POST /posts). */
export function createPost(input: PostInput): Promise<Post> {
  return api<Post>('/posts', { method: 'POST', body: JSON.stringify(input) });
}

/** Marks a post adopted, or available again (PATCH /posts/{postId}). */
export function changePostStatus(postId: number, status: PostStatus): Promise<Post> {
  return api<Post>(`/posts/${postId}`, { method: 'PATCH', body: JSON.stringify({ status }) });
}

/** All the staff calls together, so screens can take a fake set in tests. */
export const staffApi = { listMyShelters, listShelterPosts, createPost, changePostStatus };
export type StaffApi = typeof staffApi;
