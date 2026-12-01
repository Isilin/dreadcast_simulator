import { useNavigate } from '@tanstack/react-router';
import { useState, type SubmitEvent } from 'react';

import styles from './LoginForm.module.css';

interface LoginFormProps {
  /** Page the visitor came from: back there once signed in. */
  redirectTo?: string;
}

export const LoginForm = ({ redirectTo }: LoginFormProps) => {
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    const emailValue = email.trim();
    if (!emailValue || !password) {
      setErrorMessage('Saisissez votre adresse e-mail et votre mot de passe.');
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);

    const { signInWithPassword } = await import('../../services/auth.service');
    const { error } = await signInWithPassword({
      email: emailValue,
      password,
    });

    setIsSubmitting(false);

    if (error) {
      setErrorMessage(error.message);
      return;
    }

    await navigate({ href: redirectTo ?? '/' });
  };

  return (
    <div className={styles.page}>
      <section className={styles.panel} aria-labelledby="connexion-title">
        <h1 id="connexion-title" className={styles.title}>
          Connexion
        </h1>
        <p className={styles.subtitle}>
          Le simulateur s’utilise sans compte. Connectez-vous pour retrouver vos
          builds sur tous vos appareils et accéder à la Communauté.
        </p>

        {/* Our own messages, in French: the browser's follow its language. */}
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <label className={styles.label} htmlFor="auth-user">
            Adresse e-mail
          </label>
          <input
            className={styles.input}
            id="auth-user"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="vous@exemple.fr"
            required
            disabled={isSubmitting}
          />

          <label className={styles.label} htmlFor="auth-password">
            Mot de passe
          </label>
          <input
            className={styles.input}
            id="auth-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="••••••••"
            required
            disabled={isSubmitting}
          />

          {errorMessage ? (
            <p className={styles.error} role="alert">
              {errorMessage}
            </p>
          ) : null}

          <button
            className={styles.submit}
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Connexion en cours...' : 'Se connecter'}
          </button>
        </form>

        {/* No sign-up form: accounts are made by hand (admin CLI). */}
        <p className={styles.accountHelp}>
          <strong>Pas encore de compte ?</strong> Les comptes sont créés par
          l’administrateur du simulateur : demandez le vôtre sur Discord
          (isilibn) ou en jeu à Pelagia.
        </p>
      </section>
    </div>
  );
};
