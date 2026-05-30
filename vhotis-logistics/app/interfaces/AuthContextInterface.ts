export default interface AuthContextInterface {
  onLogin: () => void;
  handleLogout: () => void;
  rememberMe: boolean;
  setRememberMe: (rememberMe: boolean) => void;
}

