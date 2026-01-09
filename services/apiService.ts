
/// <reference types="vite/client" />

import { User, Movie, Review, DiscussionThread } from '../types';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

class ApiService {
  private async request(endpoint: string, options: RequestInit = {}) {
    // Get userId from local storage for session tracking
    let headers: any = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    try {
      const session = localStorage.getItem('diditslap_session');
      if (session) {
        const user = JSON.parse(session);
        if (user.id) {
          headers['x-user-id'] = user.id;
        }
      }
    } catch (e) { }

    const response = await fetch(`${BASE_URL}${endpoint}`, {
      ...options,
      headers
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Network response was not ok');
    }

    return data;
  }


  // Auth
  async login(emailOrUsername: string, password?: string): Promise<User> {
    const user = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ emailOrUsername, password }),
    });
    localStorage.setItem('diditslap_session', JSON.stringify(user));
    return user;
  }

  async register(userData: any): Promise<User> {
    const user = await this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
    localStorage.setItem('diditslap_session', JSON.stringify(user));
    return user;
  }

  async forgotPassword(email: string): Promise<any> {
    return this.request('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  }

  async verifyResetCode(email: string, code: string): Promise<any> {
    return this.request('/auth/verify-reset-code', {
      method: 'POST',
      body: JSON.stringify({ email, code }),
    });
  }

  async resetPassword(email: string, code: string, newPassword: string): Promise<any> {
    return this.request('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email, code, newPassword }),
    });
  }

  logout() {
    localStorage.removeItem('diditslap_session');
  }

  getSession(): User | null {
    const session = localStorage.getItem('diditslap_session');
    return session ? JSON.parse(session) : null;
  }

  async getUsers(): Promise<User[]> {
    return this.request('/users');
  }

  async deleteUser(userId: string): Promise<any> {
    return this.request(`/users/${userId}`, {
      method: 'DELETE',
    });
  }

  async updateUserRole(userId: string, role: string): Promise<any> {
    return this.request(`/users/${userId}/role`, {
      method: 'PUT',
      body: JSON.stringify({ role }),
    });
  }

  // Social
  async toggleFollow(followingId: string, followerId: string): Promise<{ success: boolean; isFollowing: boolean }> {
    return this.request(`/users/${followingId}/follow`, {
      method: 'POST',
      body: JSON.stringify({ followerId })
    });
  }

  async getSocialStats(userId: string, viewerId?: string): Promise<{ followers: number; following: number; isFollowing: boolean }> {
    const query = viewerId ? `?viewerId=${viewerId}` : '';
    return this.request(`/users/${userId}/social${query}`);
  }

  async getFollowing(userId: string): Promise<User[]> {
    return this.request(`/users/${userId}/following`);
  }

  async searchUsers(query: string): Promise<User[]> {
    return this.request(`/users/search?q=${encodeURIComponent(query)}`);
  }

  async getFeed(userId: string): Promise<any[]> {
    return this.request(`/feed?userId=${userId}`);
  }

  async createPost(data: any): Promise<any> {
    return this.request('/posts', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  }

  async likePost(postId: string, userId: string): Promise<any> {
    return this.request(`/posts/${postId}/like`, {
      method: 'POST',
      body: JSON.stringify({ userId })
    });
  }

  async getComments(postId: string): Promise<any[]> {
    return this.request(`/posts/${postId}/comments`);
  }

  async addPostComment(postId: string, userId: string, content: string): Promise<any> {
    return this.request(`/posts/${postId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ userId, content })
    });
  }

  // Movies
  async getMovies(): Promise<Movie[]> {
    return this.request('/movies');
  }

  async getTrendingMovies(): Promise<Movie[]> {
    return this.request('/movies/trending');
  }

  async getEditorsChoice(): Promise<Movie[]> {
    return this.request('/movies/editors-choice');
  }

  async getEditorsChoiceIds(): Promise<string[]> {
    return this.request('/movies/editors-choice/ids');
  }

  async addToEditorsChoice(movieId: string): Promise<void> {
    return this.request(`/movies/editors-choice/${movieId}`, { method: 'POST' });
  }

  async removeFromEditorsChoice(movieId: string): Promise<void> {
    return this.request(`/movies/editors-choice/${movieId}`, { method: 'DELETE' });
  }

  async updateEditorChoice(movieId: string, data: { editorialSummary: string; rankOrder: number }): Promise<void> {
    return this.request(`/movies/editors-choice/${movieId}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  }

  async addMovie(movie: Movie): Promise<Movie> {
    return this.request('/movies', {
      method: 'POST',
      body: JSON.stringify(movie),
    });
  }

  async updateMovie(movie: Movie): Promise<Movie> {
    return this.request(`/movies/${movie.id}`, {
      method: 'PUT',
      body: JSON.stringify(movie),
    });
  }

  async deleteMovie(movieId: string): Promise<void> {
    return this.request(`/movies/${movieId}`, {
      method: 'DELETE',
    });
  }

  // Reviews
  async getReviews(movieId?: string): Promise<Review[]> {
    const endpoint = movieId ? `/reviews/${movieId}` : '/reviews';
    return this.request(endpoint);
  }

  async addReview(review: Review): Promise<any> {
    return this.request('/reviews', {
      method: 'POST',
      body: JSON.stringify(review),
    });
  }

  async deleteReview(reviewId: string): Promise<void> {
    return this.request(`/reviews/${reviewId}`, {
      method: 'DELETE',
    });
  }

  // Discussions
  async getDiscussions(): Promise<DiscussionThread[]> {
    return this.request('/discussions');
  }

  async addDiscussion(data: any): Promise<DiscussionThread> {
    return this.request('/discussions', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async deleteDiscussion(threadId: string): Promise<void> {
    return this.request(`/discussions/${threadId}`, {
      method: 'DELETE',
    });
  }

  // Comments
  async addComment(data: any): Promise<any> {
    return this.request('/comments', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async deleteComment(commentId: string): Promise<void> {
    return this.request(`/comments/${commentId}`, {
      method: 'DELETE',
    });
  }

  // Payments
  async createPaymentOrder(amount: number): Promise<any> {
    return this.request('/payment/order', {
      method: 'POST',
      body: JSON.stringify({ amount }),
    });
  }

  async verifyPayment(data: any): Promise<any> {
    return this.request('/payment/verify', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async mockUpgrade(userId: string): Promise<any> {
    return this.request('/payment/mock-upgrade', {
      method: 'POST',
      body: JSON.stringify({ userId }),
    });
  }

  async updateUserSchedule(userId: string, schedule: any[]): Promise<any> {
    return this.request(`/users/${userId}/schedule`, {
      method: 'PUT',
      body: JSON.stringify({ schedule }),
    });
  }

  async updateUserWatchlist(userId: string, watchlist: string[]): Promise<any> {
    return this.request(`/users/${userId}/watchlist`, {
      method: 'PUT',
      body: JSON.stringify({ watchlist }),
    });
  }

  async getUser(id: string): Promise<User> {
    return this.request(`/users/${id}`);
  }

  async createSchedule(userId: string, movieId: string, date: string, notes: string, invitedUsername?: string): Promise<any> {
    return this.request('/schedule/create', {
      method: 'POST',
      body: JSON.stringify({ userId, movieId, date, notes, invitedUsername }),
    });
  }

  async getAnalytics(): Promise<any> {
    return this.request('/admin/analytics');
  }

  async incrementView(movieId: string): Promise<void> {
    return this.request(`/movies/${movieId}/view`, { method: 'POST' });
  }
}

export const api = new ApiService();
export default api;
