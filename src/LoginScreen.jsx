/**
 * 🔐 LoginScreen.jsx (웹용)
 * 이메일/비밀번호 로그인 + 회원가입
 */

import { useState } from 'react';
import { auth } from './firebase';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
} from 'firebase/auth';

const C = {
  primary:      '#1565C0',
  primaryLight: '#E3F0FC',
  bg:           '#EFF4FB',
  card:         '#FFFFFF',
  text:         '#0D1B3E',
  sub:          '#5C6D8C',
  muted:        '#A4B3CC',
  border:       '#DDE8F5',
  danger:       '#E53935',
  shadow:       'rgba(13, 71, 161, 0.10)',
};

export default function LoginScreen() {
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');

  const validate = () => {
    if (!email.trim()) {
      setError('이메일을 입력해주세요.');
      return false;
    }
    if (!email.includes('@')) {
      setError('올바른 이메일 형식이 아니에요.');
      return false;
    }
    if (!password) {
      setError('비밀번호를 입력해주세요.');
      return false;
    }
    if (password.length < 6) {
      setError('비밀번호는 최소 6자 이상이어야 해요.');
      return false;
    }
    setError('');
    return true;
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      if (isSignUp) {
        await createUserWithEmailAndPassword(auth, email.trim(), password);
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
    } catch (err) {
      console.log('Auth error:', err.code);
      setError(getErrorMessage(err.code));
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleSubmit();
  };

  const getErrorMessage = (code) => {
    switch (code) {
      case 'auth/email-already-in-use':
        return '이미 가입된 이메일이에요. 로그인을 시도해보세요.';
      case 'auth/invalid-email':
        return '올바른 이메일 형식이 아니에요.';
      case 'auth/weak-password':
        return '비밀번호는 6자 이상으로 설정해주세요.';
      case 'auth/user-not-found':
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
        return '이메일 또는 비밀번호가 일치하지 않아요.';
      case 'auth/network-request-failed':
        return '네트워크 연결을 확인해주세요.';
      case 'auth/too-many-requests':
        return '너무 많은 시도가 있었어요. 잠시 후 다시 시도해주세요.';
      default:
        return '오류가 발생했어요: ' + code;
    }
  };

  return (
    <div style={styles.root}>
      <div style={styles.brand}>
        <div style={styles.brandIcon}>📚</div>
        <h1 style={styles.brandTitle}>단어장</h1>
        <p style={styles.brandSub}>장기 기억 단어 학습</p>
      </div>

      <div style={styles.card}>
        <h2 style={styles.cardTitle}>
          {isSignUp ? '회원가입' : '로그인'}
        </h2>

        <div style={styles.field}>
          <label style={styles.label}>이메일</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="example@email.com"
            disabled={loading}
            style={styles.input}
            autoCapitalize="none"
            autoComplete="email"
          />
        </div>

        <div style={styles.field}>
          <label style={styles.label}>비밀번호</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="6자 이상"
            disabled={loading}
            style={styles.input}
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
          />
        </div>

        {error && <div style={styles.error}>{error}</div>}

        <button
          onClick={handleSubmit}
          disabled={loading}
          style={{
            ...styles.mainBtn,
            opacity: loading ? 0.6 : 1,
            cursor: loading ? 'not-allowed' : 'pointer',
          }}
        >
          {loading ? '처리 중...' : (isSignUp ? '회원가입' : '로그인')}
        </button>

        <div style={styles.switchRow}>
          <span style={styles.switchHint}>
            {isSignUp ? '이미 계정이 있으신가요?' : '계정이 없으신가요?'}
          </span>
          <button
            onClick={() => { setIsSignUp(v => !v); setError(''); }}
            disabled={loading}
            style={styles.switchBtn}
          >
            {isSignUp ? '로그인' : '회원가입'}
          </button>
        </div>
      </div>

      <p style={styles.guide}>
        ※ 같은 계정으로 폰과 노트북에서<br/>
        단어장을 동기화하여 사용할 수 있어요
      </p>
    </div>
  );
}

const styles = {
  root: {
    minHeight: '100vh',
    backgroundColor: C.bg,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '24px',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  },
  brand: {
    textAlign: 'center',
    marginBottom: '32px',
  },
  brandIcon: {
    fontSize: '64px',
    marginBottom: '12px',
  },
  brandTitle: {
    fontSize: '36px',
    fontWeight: 800,
    color: C.primary,
    letterSpacing: '1px',
    margin: 0,
  },
  brandSub: {
    fontSize: '14px',
    color: C.sub,
    marginTop: '6px',
    marginBottom: 0,
  },
  card: {
    backgroundColor: C.card,
    borderRadius: '20px',
    padding: '32px',
    width: '100%',
    maxWidth: '400px',
    boxShadow: `0 4px 14px ${C.shadow}`,
  },
  cardTitle: {
    fontSize: '22px',
    fontWeight: 800,
    color: C.text,
    marginBottom: '24px',
    textAlign: 'center',
    marginTop: 0,
  },
  field: {
    marginBottom: '18px',
  },
  label: {
    display: 'block',
    fontSize: '13px',
    fontWeight: 700,
    color: C.text,
    marginBottom: '8px',
  },
  input: {
    width: '100%',
    backgroundColor: C.bg,
    borderRadius: '12px',
    padding: '13px 15px',
    fontSize: '15px',
    color: C.text,
    border: `1.5px solid ${C.border}`,
    outline: 'none',
    boxSizing: 'border-box',
    fontFamily: 'inherit',
  },
  error: {
    backgroundColor: '#FEECEC',
    color: C.danger,
    padding: '10px 14px',
    borderRadius: '10px',
    fontSize: '13px',
    fontWeight: 600,
    marginBottom: '14px',
  },
  mainBtn: {
    width: '100%',
    backgroundColor: C.primary,
    color: '#FFF',
    border: 'none',
    borderRadius: '13px',
    padding: '14px',
    fontSize: '16px',
    fontWeight: 800,
    letterSpacing: '0.5px',
    marginTop: '8px',
    fontFamily: 'inherit',
    transition: 'opacity 0.2s',
  },
  switchRow: {
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: '20px',
    gap: '8px',
  },
  switchHint: {
    fontSize: '13px',
    color: C.sub,
  },
  switchBtn: {
    fontSize: '13px',
    fontWeight: 800,
    color: C.primary,
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    padding: 0,
    fontFamily: 'inherit',
  },
  guide: {
    fontSize: '12px',
    color: C.muted,
    textAlign: 'center',
    lineHeight: 1.6,
    marginTop: '24px',
    maxWidth: '400px',
  },
};