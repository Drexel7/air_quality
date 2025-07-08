import React, { useState, useEffect } from 'react';
import { useAuth } from '../auth/useAuth';

const LoginForm = () => {
  const { login, isLoading } = useAuth();
  const [formData, setFormData] = useState({
    username: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // verifica erorile de login cand componenta se incarca (dupa refresh)
  useEffect(() => {
    // verifica daca a fost o incercare recenta de login esuata
    const loginError = sessionStorage.getItem('loginError');
    const loginAttemptTime = sessionStorage.getItem('loginAttemptTime');
    
    if (loginError && loginAttemptTime) {
      const attemptTime = parseInt(loginAttemptTime);
      const currentTime = Date.now();
      
      // afiseaza eroarea daca incercarea a fost in ultimele 30 secunde
      if (currentTime - attemptTime < 30000) {
        setError(loginError);
        // curata eroarea stocata dupa afisare
        sessionStorage.removeItem('loginError');
        sessionStorage.removeItem('loginAttemptTime');
      } else {
        // curata erorile vechi
        sessionStorage.removeItem('loginError');
        sessionStorage.removeItem('loginAttemptTime');
      }
    }
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // curata eroarea cand utilizatorul incepe sa scrie
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(''); // curata erorile anterioare

    // validare de baza
    if (!formData.username.trim() || !formData.password.trim()) {
      setError('Toate campurile sunt obligatorii');
      return;
    }

    // stocheaza informatiile despre incercarea de login inainte de request
    sessionStorage.setItem('loginAttemptTime', Date.now().toString());

    const result = await login(formData.username.trim(), formData.password);
    
    // verifica daca login-ul a esuat
    if (!result || !result.success) {
      const errorMessage = result?.error || 'Username sau parola incorecta';
      setError(errorMessage);
      
      // stocheaza eroarea in sessionStorage in caz ca pagina se reincarca
      sessionStorage.setItem('loginError', errorMessage);
      return;
    }
    
    // login reusit - curata formularul, eroarea si eroarea stocata
    setFormData({ username: '', password: '' });
    setError('');
    sessionStorage.removeItem('loginError');
    sessionStorage.removeItem('loginAttemptTime');
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <div className="login-icon">🌍</div>
          <h1 className="login-title">IoT Air Quality</h1>
          <p className="login-subtitle">Monitorizare mediu in timp real</p>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          {error && (
            <div className="login-error">
              <span className="error-icon">⚠️</span>
              {error}
            </div>
          )}

          <div className="form-group">
            <label htmlFor="username" className="form-label">
              Username
            </label>
            <input
              type="text"
              id="username"
              name="username"
              value={formData.username}
              onChange={handleChange}
              className={`form-input ${error ? 'input-error' : ''}`}
              placeholder="Introdu username-ul"
              autoComplete="username"
              disabled={isLoading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="password" className="form-label">
              Parola
            </label>
            <div className="password-input-wrapper">
              <input
                type={showPassword ? 'text' : 'password'}
                id="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                className={`form-input ${error ? 'input-error' : ''}`}
                placeholder="Introdu parola"
                autoComplete="current-password"
                disabled={isLoading}
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                disabled={isLoading}
                aria-label="Toggle password visibility"
              >
                {showPassword ? 'Ascunde' : 'Arata'}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="login-button"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <span className="loading-spinner">Se incarca...</span>
                Se autentifica...
              </>
            ) : (
              <>
                Autentificare
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default LoginForm;