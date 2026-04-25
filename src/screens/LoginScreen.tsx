import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ActivityIndicator, Alert,
} from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { COLORS, RADIUS, SHADOW } from '../components/theme';

export function LoginScreen() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Champs requis', 'Veuillez saisir votre email et mot de passe.');
      return;
    }
    setLoading(true);
    const success = await login(email.trim().toLowerCase(), password);
    setLoading(false);
    if (!success) {
      Alert.alert('Connexion échouée', 'Email ou mot de passe incorrect.');
    }
  };

  const fillCredentials = (role: 'admin' | 'student') => {
    if (role === 'admin') {
      setEmail('admin@campus.ma');
      setPassword('admin123');
    } else {
      setEmail('etudiant@campus.ma');
      setPassword('etudiant123');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.inner}>
        <View style={styles.logoBox}>
          <Text style={styles.logoIcon}>🎓</Text>
          <Text style={styles.appName}>CampusEvents AI</Text>
          <Text style={styles.tagline}>Votre agenda universitaire intelligent</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Connexion</Text>

          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            placeholder="votre@email.ma"
            placeholderTextColor={COLORS.disabled}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            autoCorrect={false}
          />

          <Text style={styles.label}>Mot de passe</Text>
          <View style={styles.passwordRow}>
            <TextInput
              style={[styles.input, styles.passwordInput]}
              placeholder="••••••••"
              placeholderTextColor={COLORS.disabled}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeBtn}>
              <Text style={styles.eyeIcon}>{showPassword ? '🙈' : '👁️'}</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={[styles.loginBtn, loading && styles.loginBtnDisabled]}
            onPress={handleLogin}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.loginBtnText}>Se connecter</Text>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.demoCard}>
          <Text style={styles.demoTitle}>Comptes de démonstration</Text>
          <TouchableOpacity style={styles.demoBtn} onPress={() => fillCredentials('admin')}>
            <Text style={styles.demoBtnIcon}>🛡️</Text>
            <View>
              <Text style={styles.demoBtnLabel}>Administrateur</Text>
              <Text style={styles.demoBtnSub}>admin@campus.ma</Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity style={styles.demoBtn} onPress={() => fillCredentials('student')}>
            <Text style={styles.demoBtnIcon}>🎓</Text>
            <View>
              <Text style={styles.demoBtnLabel}>Étudiant</Text>
              <Text style={styles.demoBtnSub}>etudiant@campus.ma</Text>
            </View>
          </TouchableOpacity>
        </View>

        <Text style={styles.footer}>Université Abdelmalek Essaâdi — Département Informatique</Text>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  inner: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 32,
  },
  logoBox: {
    alignItems: 'center',
    marginBottom: 28,
  },
  logoIcon: {
    fontSize: 52,
    marginBottom: 8,
  },
  appName: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: 14,
    color: COLORS.subtext,
    marginTop: 4,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: 24,
    ...SHADOW,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 20,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.text,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: COLORS.text,
    backgroundColor: COLORS.background,
    marginBottom: 14,
  },
  passwordRow: {
    position: 'relative',
    marginBottom: 14,
  },
  passwordInput: {
    marginBottom: 0,
    paddingRight: 48,
  },
  eyeBtn: {
    position: 'absolute',
    right: 12,
    top: 12,
  },
  eyeIcon: {
    fontSize: 18,
  },
  loginBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  loginBtnDisabled: {
    opacity: 0.6,
  },
  loginBtnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
  },
  demoCard: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: 16,
    ...SHADOW,
    marginBottom: 20,
  },
  demoTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.subtext,
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  demoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: COLORS.background,
    borderRadius: RADIUS.md,
    marginBottom: 8,
  },
  demoBtnIcon: {
    fontSize: 24,
  },
  demoBtnLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
  },
  demoBtnSub: {
    fontSize: 12,
    color: COLORS.subtext,
  },
  footer: {
    textAlign: 'center',
    fontSize: 11,
    color: COLORS.disabled,
  },
});
