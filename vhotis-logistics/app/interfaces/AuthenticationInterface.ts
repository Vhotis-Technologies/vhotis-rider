/* Defines the authentication state to manage the users authentication information */
export default interface AuthInterface {
  user: UserInterface | null;
  isAuthenticated: boolean;
  status: string;
  hasActiveOrder: boolean;
  access: string;
  refresh: string;
  is_verified: boolean;
  loginFormData: LoginFormData;
  isLoading: boolean;
  error: string | null;
}

/* Defines the users object which will include the users information and authentication information
 */
export interface UserInterface {
  id: string;
  first_name: string;
  last_name?: string;
  phone: string;
  email?: string;
  is_approved?: boolean;
  is_verified?: boolean;
  rider_status?: string;
  is_online?: boolean;
  has_active_order?: boolean;
}

/* Defines the login form data structure */
export interface LoginFormData {
  email: string;
  password: string;
}
