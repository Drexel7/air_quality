import { useState, useEffect, useContext, createContext } from 'react';
import { API_BASE_URL } from '../utils/functions';

// context pentru autentificare
const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// provider pentru autentificare
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('auth_token'));
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // functii utilitare
  const saveToken = (newToken) => {
    try {
      localStorage.setItem('auth_token', newToken);
      setToken(newToken);
    } catch (error) {
      console.error('Eroare la salvarea token-ului:', error);
    }
  };

  const removeToken = () => {
    try {
      localStorage.removeItem('auth_token');
      setToken(null);
    } catch (error) {
      console.error('Eroare la eliminarea token-ului:', error);
    }
  };

  const getAuthHeaders = () => {
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  // parsarea a jwt
  const parseJWT = (token) => {
    try {
      if (!token) return null;
      
      const parts = token.split('.');
      if (parts.length !== 3) return null;
      
      const payload = parts[1];
      const decoded = JSON.parse(atob(payload));
      return decoded;
    } catch (error) {
      console.error('Eroare la parsarea JWT:', error);
      return null;
    }
  };

  // functii pentru autentificare
  const login = async (username, password) => {
    try {
      setIsLoading(true);

      console.log('Se incearca login-ul pentru:', username);
      console.log('API URL:', `${API_BASE_URL}/api/auth/login`);

      const requestBody = { username, password };
      console.log('Request body:', requestBody);

      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          //'Cache-Control': 'no-cache',
        },
        body: JSON.stringify(requestBody),
        mode: 'cors',
        credentials: 'include'
      });

      console.log('Status raspuns:', response.status);
      console.log('Raspuns ok:', response.ok);
      
      // citeste raspunsul ca text pentru a gestiona erorile de parsare
      const responseText = await response.text();
      console.log('Raspuns raw:', responseText);

      let responseData;
      try {
        responseData = JSON.parse(responseText);
      } catch (parseError) {
        console.error('Eroare la parsarea raspunsului ca JSON:', parseError);
        throw new Error('Invalid response from server');
      }

      console.log('Date raspuns parsat:', responseData);
      
      if (!response.ok) {
        console.error('Eroare raspuns login:', responseData);
        throw new Error(responseData.message || `Server error: ${response.status}`);
      }

      // valideaza structura raspunsului
      if (!responseData.token) {
        throw new Error('Token nu a fost primit de la server');
      }

      if (!responseData.user) {
        throw new Error('User data nu a fost primita de la server');
      }

      // testeaza parsarea token-ului
      const parsedToken = parseJWT(responseData.token);
      if (!parsedToken) {
        throw new Error('Token invalid primit de la server');
      }

      // salveaza token-ul si datele utilizatorului
      saveToken(responseData.token);
      setUser(responseData.user);
      setIsAuthenticated(true);

      console.log('Login reusit pentru utilizatorul:', responseData.user.username);
      return { success: true, message: responseData.message };

    } catch (error) {
      console.error('Login esuat:', error.message);
      // curata orice date potent corupte
      removeToken();
      setUser(null);
      setIsAuthenticated(false);
      return { success: false, error: error.message };
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      console.log('Se efectueaza logout...');
      
      // notifica serverul despre logout 
      if (token) {
        try {
          await fetch(`${API_BASE_URL}/api/auth/logout`, {
            method: 'POST',
            headers: getAuthHeaders(),
          });
        } catch (error) {
          console.warn('Notificarea logout a esuat (nu este critica):', error.message);
        }
      }
    } catch (error) {
      console.warn('Notificarea logout catre server a esuat:', error);
    } finally {
      removeToken();
      setUser(null);
      setIsAuthenticated(false);
      console.log('Utilizator delogat cu succes');
    }
  };

  const verifyToken = async () => {
    if (!token) {
      setIsLoading(false);
      setIsAuthenticated(false);
      return false;
    }

    try {
      console.log('Se verifica token-ul...');

      // prima verificare, daca token-ul poate fi parsat
      const parsedToken = parseJWT(token);
      if (!parsedToken) {
        console.warn('Token-ul nu poate fi parsat, se elimina...');
        removeToken();
        setIsAuthenticated(false);
        setIsLoading(false);
        return false;
      }

      // verifica daca token-ul este expirat (verificare client-side)
      const now = Math.floor(Date.now() / 1000);
      if (parsedToken.exp && parsedToken.exp < now) {
        console.warn('Token expirat (verificare client-side), se elimina...');
        removeToken();
        setIsAuthenticated(false);
        setIsLoading(false);
        return false;
      }

      // verifica cu serverul
      const response = await fetch(`${API_BASE_URL}/api/auth/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token }),
      });

      if (!response.ok) {
        throw new Error(`Verificarea server a esuat: ${response.status}`);
      }

      const responseData = await response.json();

      if (responseData.success && responseData.user) {
        setUser(responseData.user);
        setIsAuthenticated(true);
        console.log('Token verificat cu succes pentru:', responseData.user.username);
        return true;
      } else {
        throw new Error('Raspuns invalid de la server');
      }
    } catch (error) {
      console.error('Verificarea token-ului a esuat:', error.message);
      removeToken();
      setUser(null);
      setIsAuthenticated(false);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // fetch autentificat
  const authenticatedFetch = async (url, options = {}) => {
    if (!token) {
      throw new Error('Nu este disponibil token-ul de autentificare');
    }

    const config = {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
        ...getAuthHeaders(),
      },
    };

    try {
      console.log('Se efectueaza request autentificat la:', url);
      const response = await fetch(url, config);

      // gestioneaza 401 Unauthorized - token expirat
      if (response.status === 401) {
        console.warn('Token expirat in timpul request-ului, se efectueaza logout...');
        await logout();
        throw new Error('Sesiunea a expirat. Te rog sa te autentifici din nou.');
      }

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      return response;
    } catch (error) {
      if (error.message.includes('Sesiunea a expirat')) {
        throw error;
      }
      console.error('Eroare de retea in fetch autentificat:', error);
      throw new Error(`Eroare de retea: ${error.message}`);
    }
  };

  // efecte
  useEffect(() => {
    // verifica token-ul la pornirea aplicatiei
    verifyToken();
  }, []);

  // auto-logout la expirarea token-ului
  useEffect(() => {
    if (!token) return;

    const parsedToken = parseJWT(token);
    if (!parsedToken || !parsedToken.exp) return;

    const expirationTime = parsedToken.exp * 1000; // converteste in milisecunde
    const currentTime = Date.now();
    const timeUntilExpiry = expirationTime - currentTime;

    if (timeUntilExpiry > 0) {
      console.log(`Token-ul expira in ${Math.round(timeUntilExpiry / 1000 / 60)} minute`);
      
      const timeoutId = setTimeout(() => {
        console.log('Token expirat, auto-logout');
        logout();
      }, timeUntilExpiry);

      return () => clearTimeout(timeoutId);
    } else {
      // token-ul deja expirat
      console.log('Token-ul este deja expirat, se efectueaza logout');
      logout();
    }
  }, [token]);

  // valoarea contextului
  const value = {
    // State
    user,
    token,
    isLoading,
    isAuthenticated,

    // Functions
    login,
    logout,
    verifyToken,
    authenticatedFetch,
    getAuthHeaders,

    // Utility
    isLoggedIn: isAuthenticated && user && token,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

// componenta auth guard
export const AuthGuard = ({ children, fallback = null }) => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="loading-overlay">
        <div className="loading-content">
          <div className="loading-spinner">⟳</div>
          <div className="loading-text">Se verifica autentificarea...</div>
        </div>
        </div>
      );
  }

  if (!isAuthenticated) {
    return fallback;
  }

  return children;
};