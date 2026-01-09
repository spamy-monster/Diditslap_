
// Fix: Moved INITIAL_MOVIES and MOCK_ADMIN imports to constants.ts as they are not defined in types.ts
import { User, Movie, Review, UserRole } from '../types';
import { INITIAL_MOVIES, MOCK_ADMIN } from '../constants';

/**
 * SIMULATED MYSQL DATABASE SERVICE
 * This mimics a relational database behavior using localStorage.
 */
class DbService {
  private readonly STORAGE_KEYS = {
    USERS: 'diditslap_users',
    MOVIES: 'diditslap_movies',
    REVIEWS: 'diditslap_reviews',
    SESSION: 'diditslap_session'
  };

  private simulateLatency() {
    return new Promise(resolve => setTimeout(resolve, 800));
  }

  // --- Initialize DB ---
  constructor() {
    this.init();
  }

  private init() {
    const users = this.getUsers();
    if (!users.find(u => u.email === 'admin@diditslap.com')) {
      users.push({
        id: 'a1',
        firstName: 'Admin',
        lastName: 'System',
        username: 'admin',
        email: 'admin@diditslap.com',
        role: UserRole.ADMIN,
        password: 'admin', // Default password
        watchlist: [],
        personalSchedule: []
      });
      this.saveUsers(users);
    }
  }

  // --- User / Auth Table Operations ---
  public getUsers(): any[] {
    const data = localStorage.getItem(this.STORAGE_KEYS.USERS);
    return data ? JSON.parse(data) : [];
  }

  private saveUsers(users: any[]) {
    localStorage.setItem(this.STORAGE_KEYS.USERS, JSON.stringify(users));
  }

  async login(emailOrUsername: string, password?: string): Promise<User> {
    await this.simulateLatency();
    const users = this.getUsers();
    const user = users.find(u => u.email === emailOrUsername || u.username === emailOrUsername);
    
    if (!user) throw new Error("User not found in database.");
    
    // Check password (stored in plain text for this mock app)
    if (password && user.password !== password) {
        throw new Error("Invalid credentials.");
    }

    localStorage.setItem(this.STORAGE_KEYS.SESSION, JSON.stringify(user));
    return user;
  }

  async register(userData: Partial<User> & { password?: string }): Promise<User> {
    await this.simulateLatency();
    const users = this.getUsers();
    
    if (users.find(u => u.email === userData.email)) {
      throw new Error("Account with this email already exists.");
    }

    const newUser: User & { password?: string } = {
      id: `u${Date.now()}`,
      firstName: userData.firstName || '',
      lastName: userData.lastName || '',
      username: userData.username || '',
      email: userData.email || '',
      role: UserRole.USER,
      watchlist: [],
      personalSchedule: [],
      password: userData.password || '',
      ...userData
    };

    users.push(newUser);
    this.saveUsers(users);
    localStorage.setItem(this.STORAGE_KEYS.SESSION, JSON.stringify(newUser));
    return newUser;
  }

  async resetPassword(email: string, newPassword: string): Promise<void> {
    await this.simulateLatency();
    const users = this.getUsers();
    const userIndex = users.findIndex(u => u.email === email);
    
    if (userIndex === -1) {
      throw new Error("No account found with this email address.");
    }

    users[userIndex].password = newPassword;
    this.saveUsers(users);
  }

  async checkUserExists(email: string): Promise<boolean> {
    await this.simulateLatency();
    const users = this.getUsers();
    return users.some(u => u.email === email);
  }

  async logout() {
    localStorage.removeItem(this.STORAGE_KEYS.SESSION);
  }

  async getSession(): Promise<User | null> {
    const session = localStorage.getItem(this.STORAGE_KEYS.SESSION);
    return session ? JSON.parse(session) : null;
  }

  // --- Movie Table Operations ---
  async getMovies(): Promise<Movie[]> {
    const data = localStorage.getItem(this.STORAGE_KEYS.MOVIES);
    return data ? JSON.parse(data) : [];
  }

  async saveMovies(movies: Movie[]) {
    localStorage.setItem(this.STORAGE_KEYS.MOVIES, JSON.stringify(movies));
  }

  // --- Review Table Operations ---
  async getReviews(): Promise<Review[]> {
    const data = localStorage.getItem(this.STORAGE_KEYS.REVIEWS);
    return data ? JSON.parse(data) : [];
  }

  async saveReviews(reviews: Review[]) {
    localStorage.setItem(this.STORAGE_KEYS.REVIEWS, JSON.stringify(reviews));
  }
}

export const db = new DbService();
