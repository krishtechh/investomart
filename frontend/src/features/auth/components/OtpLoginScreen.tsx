import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Image,
  TextInput,
  type TextInputInstance,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Keyboard,
  StatusBar,
  Platform,
  KeyboardAvoidingView,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowRight,
  ShieldCheck,
  Building2,
  TrendingUp,
  ChevronDown,
  ArrowLeft,
  CheckCircle2,
  UserCircle,
} from 'lucide-react-native';
import { BrandLogo } from '../../../shared/components/BrandLogo';
import { ApiError } from '../../../core/api/client';
import { requestOtp, verifyOtp } from '../../../core/api/investormart';
import type { StoredSession } from '../../../core/auth/session';

const villaBg = require('../../../../assets/landing-villa.jpg');

export type SignupRole = 'client' | 'builder' | 'owner' | 'broker';

export interface SignupDetails {
  role: SignupRole;
  name: string;
  email: string;
  company_name?: string;
}

interface OtpLoginScreenProps {
  onLoginSuccess: (session: StoredSession, signupDetails?: SignupDetails) => void | Promise<void>;
  onBack?: () => void;
  onSkip?: () => void;
}

export const OtpLoginScreen: React.FC<OtpLoginScreenProps> = ({
  onLoginSuccess,
  onBack,
  onSkip,
}) => {
  const insets = useSafeAreaInsets();
  const topInset = Math.max(insets.top, Platform.OS === 'android' ? (StatusBar.currentHeight || 24) : 44);
  const bottomInset = Math.max(insets.bottom, 14);

  const [phoneNumber, setPhoneNumber] = useState('');
  const [isOtpSent, setIsOtpSent] = useState(false);
  const [isSignUpMode, setIsSignUpMode] = useState(false);
  const [selectedRole, setSelectedRole] = useState<SignupRole>('client');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [otpCode, setOtpCode] = useState(['', '', '', '', '', '']);
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [resendAvailableAt, setResendAvailableAt] = useState<number | null>(null);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [focusedOtpIndex, setFocusedOtpIndex] = useState<number | null>(null);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const otpInputs = useRef<Array<TextInputInstance | null>>([]);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, () => setIsKeyboardVisible(true));
    const hideSub = Keyboard.addListener(hideEvent, () => setIsKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  useEffect(() => {
    if (!isOtpSent) return undefined;

    const interval = setInterval(() => setNow(Date.now()), 1_000);
    return () => clearInterval(interval);
  }, [isOtpSent]);

  const resendSecondsRemaining = resendAvailableAt === null
    ? 0
    : Math.max(0, Math.ceil((resendAvailableAt - now) / 1_000));
  const otpExpired = expiresAt !== null && now >= expiresAt;

  const resetOtpChallenge = () => {
    Keyboard.dismiss();
    setIsOtpSent(false);
    setChallengeId(null);
    setOtpCode(['', '', '', '', '', '']);
    setResendAvailableAt(null);
    setExpiresAt(null);
  };

  const updateOtpDigit = (index: number, value: string) => {
    const rawDigits = value.replace(/\D/g, '');
    if (rawDigits.length >= 6) {
      const sixDigits = rawDigits.slice(0, 6).split('');
      setOtpCode(sixDigits);
      otpInputs.current[5]?.focus();
      return;
    }

    const digits = rawDigits.slice(0, 6 - index);
    const next = [...otpCode];
    digits.split('').forEach((digit, offset) => { next[index + offset] = digit; });
    if (digits === '') next[index] = '';
    setOtpCode(next);

    const nextIndex = Math.min(index + Math.max(digits.length, 1), 5);
    if (digits !== '' && nextIndex > index) otpInputs.current[nextIndex]?.focus();
  };

  const handleSendOtp = async () => {
    Keyboard.dismiss();
    const phoneDigits = phoneNumber.replace(/\D/g, '');
    if (phoneDigits.length !== 10) {
      Alert.alert('Phone Number Required', 'Please enter a valid 10-digit mobile number.');
      return;
    }
    if (isSignUpMode) {
      if (fullName.trim().length < 2) {
        Alert.alert('Full name required', 'Please enter your full name.');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        Alert.alert('Valid email required', 'Please enter a valid email address.');
        return;
      }
      if (selectedRole !== 'client' && companyName.trim().length < 2) {
        Alert.alert('Company name required', 'Please enter your company or business name.');
        return;
      }
    }
    try {
      setIsSubmitting(true);
      const challenge = await requestOtp(phoneDigits, '+91');
      setChallengeId(challenge.challenge_id);
      setOtpCode(['', '', '', '', '', '']);
      setResendAvailableAt(Date.now() + (challenge.resend_after_seconds * 1_000));
      setExpiresAt(Date.parse(challenge.expires_at));
      setIsOtpSent(true);
      setTimeout(() => otpInputs.current[0]?.focus(), 0);
    } catch (error) {
      Alert.alert('OTP not sent', error instanceof ApiError ? error.message : 'Please check your connection and try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async () => {
    Keyboard.dismiss();
    if (!challengeId || otpCode.join('').length !== 6) {
      Alert.alert('OTP Required', 'Enter the complete OTP sent to your mobile number.');
      return;
    }
    if (otpExpired) {
      Alert.alert('OTP expired', 'Request a new verification code and try again.');
      return;
    }
    try {
      setIsSubmitting(true);
      const session = await verifyOtp(challengeId, phoneNumber, otpCode.join(''));
      await onLoginSuccess(session, isSignUpMode ? {
        role: selectedRole,
        name: fullName.trim(),
        email: email.trim(),
        ...(selectedRole === 'client' ? {} : { company_name: companyName.trim() }),
      } : undefined);
    } catch (error) {
      Alert.alert('Verification failed', error instanceof ApiError ? error.message : 'Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      className="flex-1 bg-slate-900"
    >
      <StatusBar barStyle="dark-content" />

      <TouchableWithoutFeedback
        onPress={Keyboard.dismiss}
        accessible={false}
        touchSoundDisabled={true}
      >
        <View className="flex-1 bg-slate-900">
          {/* 1. UPPER HERO SECTION WITH VILLA PHOTO */}
          <View className="flex-1 relative bg-slate-900">
          {/* Full Villa Photo Background */}
          <Image
            source={villaBg}
            className="absolute inset-0 w-full h-full"
            resizeMode="cover"
          />

          {/* Top Header & Welcome Text directly overlaid on natural sky (No white box) */}
          <View
            className="absolute inset-x-0 top-0 px-6"
            style={{ paddingTop: topInset + 2 }}
          >
            {/* Brand Header Row */}
            <View className="flex-row items-center justify-between mb-2.5">
              <BrandLogo width={142} />

              <View className="flex-row items-center">
                {onSkip && !isOtpSent && (
                  <TouchableOpacity
                    onPress={() => {
                      Keyboard.dismiss();
                      onSkip();
                    }}
                    activeOpacity={0.7}
                    className="px-3 py-1.5 rounded-full bg-white/75 border border-white/60 mr-2"
                  >
                    <Text className="text-xs font-bold text-slate-800">Skip</Text>
                  </TouchableOpacity>
                )}
                {onBack && (
                  <TouchableOpacity
                    onPress={() => {
                      Keyboard.dismiss();
                      onBack();
                    }}
                    activeOpacity={0.7}
                    className="w-8 h-8 rounded-full bg-white/90 items-center justify-center border border-slate-200/60 shadow-xs"
                  >
                    <ArrowLeft size={16} color="#0f172a" />
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* Welcome Heading directly over photo */}
            <Text className="text-2xl font-black text-slate-950 tracking-tight">
              {isSignUpMode ? 'Join InvestorMart!' : 'Welcome Back!'}
            </Text>
            <Text className="text-xs text-slate-600 font-normal mt-0.5 leading-relaxed max-w-[85%]">
              {isSignUpMode
                ? 'Create your account to start your smart real estate journey.'
                : 'Login to continue your real estate journey with InvestorMart.'}
            </Text>
          </View>

          {/* Overlay Text on Middle Villa Image (hidden when keyboard shrinks hero) */}
          {!isKeyboardVisible && (
            <View className="absolute bottom-5 left-6 right-6">
              <Text className="text-2xl font-black text-white leading-tight drop-shadow-md">
                Discover{'\n'}Better{'\n'}Properties
              </Text>
              <Text className="text-xs text-white/90 font-medium mt-1 leading-snug drop-shadow-sm">
                Homes. Commercial Spaces.{'\n'}Verified Builders. All in one app.
              </Text>
            </View>
          )}
        </View>

      {/* 2. BOTTOM COMPACT WHITE CARD SHEET */}
      <View
        className="bg-white rounded-t-[32px] shadow-2xl px-6 pt-4"
        style={{ paddingBottom: bottomInset }}
      >
        {!isOtpSent ? (
          <>
            {/* Header inside Bottom Sheet */}
            <View>
                <Text className="text-base font-black text-slate-900 tracking-tight">
                  {isSignUpMode ? 'Sign Up with Phone Number' : 'Login with Phone Number'}
                </Text>
                <Text className="text-[11px] text-slate-400 font-normal mt-0.5">
                  We'll send you a One Time Password (OTP)
                </Text>

                {isSignUpMode && (
                  <>
                    <Text className="text-[11px] font-semibold text-slate-700 mt-3 mb-1.5">Select Your Role</Text>
                    <View className="flex-row space-x-2">
                      <TouchableOpacity
                        onPress={() => {
                          Keyboard.dismiss();
                          setSelectedRole('client');
                        }}
                        activeOpacity={0.8}
                        className={`flex-1 flex-row items-center justify-center py-2.5 px-2 rounded-2xl border ${
                          selectedRole === 'client' ? 'bg-emerald-50 border-emerald-600' : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <UserCircle size={16} color={selectedRole === 'client' ? '#059669' : '#64748b'} />
                        <Text className={`text-[11px] font-bold ml-1.5 ${selectedRole === 'client' ? 'text-emerald-700' : 'text-slate-600'}`}>Client</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => {
                          Keyboard.dismiss();
                          Alert.alert(
                            'Choose provider type',
                            'Builder, owner, and broker use the same workspace. This label is saved with your account.',
                            [
                              { text: 'Builder', onPress: () => setSelectedRole('builder') },
                              { text: 'Owner', onPress: () => setSelectedRole('owner') },
                              { text: 'Broker', onPress: () => setSelectedRole('broker') },
                              { text: 'Cancel', style: 'cancel' },
                            ],
                          );
                        }}
                        activeOpacity={0.8}
                        className={`flex-1 flex-row items-center justify-center py-2.5 px-2 rounded-2xl border ml-2 ${
                          selectedRole !== 'client' ? 'bg-amber-50 border-amber-600' : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <Building2 size={16} color={selectedRole !== 'client' ? '#b45309' : '#64748b'} />
                        <Text className={`text-[11px] font-bold ml-1.5 ${selectedRole !== 'client' ? 'text-amber-700' : 'text-slate-600'}`}>
                          {selectedRole === 'client' ? 'Provider' : selectedRole[0].toUpperCase() + selectedRole.slice(1)}
                        </Text>
                      </TouchableOpacity>
                    </View>

                    <Text className="text-[11px] font-semibold text-slate-700 mt-2.5 mb-1">Full Name</Text>
                    <View className="flex-row items-center bg-white border border-slate-200 rounded-2xl px-3.5 py-2 shadow-2xs">
                      <UserCircle size={16} color="#94a3b8" />
                      <TextInput value={fullName} onChangeText={setFullName} placeholder="Enter your full name" placeholderTextColor="#94a3b8" autoCapitalize="words" className="flex-1 text-sm font-medium text-slate-900 py-0.5 ml-2" />
                    </View>

                    <Text className="text-[11px] font-semibold text-slate-700 mt-2.5 mb-1">Email Address</Text>
                    <View className="flex-row items-center bg-white border border-slate-200 rounded-2xl px-3.5 py-2 shadow-2xs">
                      <TextInput value={email} onChangeText={setEmail} placeholder="name@example.com" placeholderTextColor="#94a3b8" keyboardType="email-address" autoCapitalize="none" className="flex-1 text-sm font-medium text-slate-900 py-0.5" />
                    </View>

                    {selectedRole !== 'client' && (
                      <>
                        <Text className="text-[11px] font-semibold text-slate-700 mt-2.5 mb-1">Company / Business Name</Text>
                        <View className="flex-row items-center bg-white border border-slate-200 rounded-2xl px-3.5 py-2 shadow-2xs">
                          <Building2 size={16} color="#94a3b8" />
                          <TextInput value={companyName} onChangeText={setCompanyName} placeholder="Enter your business name" placeholderTextColor="#94a3b8" autoCapitalize="words" className="flex-1 text-sm font-medium text-slate-900 py-0.5 ml-2" />
                        </View>
                      </>
                    )}
                  </>
                )}

                {/* Input Label */}
                <Text className="text-[11px] font-semibold text-slate-700 mt-2.5 mb-1">
                  Phone Number
                </Text>
              </View>

            {/* Phone Input Box with Flag & +91 */}
            <View className="flex-row items-center bg-white border border-slate-200 rounded-2xl px-3.5 py-2 shadow-2xs">
              {/* Indian Flag & +91 */}
              <View className="flex-row items-center mr-2">
                <Text className="text-base mr-1.5">🇮🇳</Text>
                <Text className="text-sm font-bold text-slate-900">+91</Text>
                <ChevronDown size={14} color="#64748b" className="ml-1" />
              </View>

              {/* Vertical Divider */}
              <View className="h-5 w-px bg-slate-200 mx-2" />

              {/* Text Input */}
              <TextInput
                value={phoneNumber}
                onChangeText={setPhoneNumber}
                placeholder="Enter your phone number"
                placeholderTextColor="#94a3b8"
                keyboardType="phone-pad"
                maxLength={10}
                className="flex-1 text-sm font-bold text-slate-900 py-0.5"
              />
            </View>

            {/* Send OTP Primary Button */}
            <TouchableOpacity
              onPress={handleSendOtp}
              disabled={isSubmitting}
              activeOpacity={0.88}
              className="w-full bg-slate-950 py-3.5 rounded-full flex-row items-center justify-center shadow-md active:opacity-90 mt-3"
            >
              <Text className="text-sm font-bold text-white mr-2">
                {isSubmitting ? 'Sending...' : (isSignUpMode ? 'Register & Send OTP' : 'Send OTP')}
              </Text>
              <ArrowRight size={16} color="#ffffff" />
            </TouchableOpacity>
          </>
        ) : (
          <>
            {/* OTP Input State */}
            <View className="flex-row items-center justify-between">
              <View>
                <Text className="text-base font-black text-slate-900 tracking-tight">
                  Enter Verification Code
                </Text>
                <Text className="text-xs text-slate-400 font-normal mt-0.5">
                  Sent to +91 {phoneNumber}
                </Text>
              </View>
              <TouchableOpacity onPress={resetOtpChallenge} disabled={isSubmitting}>
                <Text className="text-xs font-bold text-emerald-600 underline">Change</Text>
              </TouchableOpacity>
            </View>

            {/* Six-digit OTP Boxes */}
            <View className="flex-row items-center justify-between my-4 -mx-1">
              {[0, 1, 2, 3, 4, 5].map((idx) => {
                const isFocused = focusedOtpIndex === idx;
                const isFilled = otpCode[idx] !== '';
                return (
                  <TextInput
                    key={idx}
                    ref={(input) => { otpInputs.current[idx] = input; }}
                    value={otpCode[idx]}
                    onChangeText={(value) => updateOtpDigit(idx, value)}
                    onFocus={() => setFocusedOtpIndex(idx)}
                    onBlur={() => setFocusedOtpIndex((current) => (current === idx ? null : current))}
                    onKeyPress={({ nativeEvent }) => {
                      if (nativeEvent.key === 'Backspace' && otpCode[idx] === '' && idx > 0) {
                        otpInputs.current[idx - 1]?.focus();
                      }
                    }}
                    keyboardType="number-pad"
                    maxLength={idx === 0 ? 6 : 1}
                    selectTextOnFocus
                    editable={!isSubmitting && !otpExpired}
                    textContentType={idx === 0 ? 'oneTimeCode' : 'none'}
                    autoComplete={idx === 0 ? 'sms-otp' : 'off'}
                    style={{ minWidth: 42, height: 54, borderWidth: 1.5 }}
                    className={`flex-1 mx-1 rounded-2xl text-center text-xl font-black text-slate-900 ${
                      isFocused
                        ? 'border-emerald-600 bg-white'
                        : isFilled
                        ? 'border-slate-400 bg-white'
                        : 'border-slate-300 bg-slate-50'
                    }`}
                  />
                );
              })}
            </View>

            <View className="items-center mb-3">
              {otpExpired ? (
                <TouchableOpacity onPress={handleSendOtp} disabled={isSubmitting} activeOpacity={0.7}>
                  <Text className="text-xs font-bold text-rose-600 underline">This code has expired. Request a new one.</Text>
                </TouchableOpacity>
              ) : resendSecondsRemaining > 0 ? (
                <Text className="text-xs text-slate-500">Resend available in {resendSecondsRemaining}s</Text>
              ) : (
                <TouchableOpacity onPress={handleSendOtp} disabled={isSubmitting} activeOpacity={0.7}>
                  <Text className="text-xs font-bold text-emerald-600 underline">Resend verification code</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Verify & Continue Button */}
            <TouchableOpacity
              onPress={handleVerifyOtp}
              disabled={isSubmitting || otpExpired}
              activeOpacity={0.88}
              className="w-full bg-slate-950 py-3.5 rounded-full flex-row items-center justify-center shadow-md active:opacity-90"
            >
              <Text className="text-sm font-bold text-white mr-2">{isSubmitting ? 'Verifying...' : 'Verify & Continue'}</Text>
              <CheckCircle2 size={16} color="#ffffff" />
            </TouchableOpacity>
          </>
        )}

        {!isOtpSent && (
          <>
            {/* Divider with "OR" */}
            <View className="flex-row items-center my-2.5">
              <View className="flex-1 h-px bg-slate-200" />
              <Text className="text-[10px] font-bold text-slate-400 uppercase tracking-widest px-3">
                OR
              </Text>
              <View className="flex-1 h-px bg-slate-200" />
            </View>

            {/* Don't have an account? Sign up (enlarged font size) */}
            <View className="flex-row items-center justify-center my-2">
              <Text className="text-sm font-semibold text-slate-700">
                {isSignUpMode ? 'Already have an account? ' : "Don't have an account? "}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  Keyboard.dismiss();
                  setIsSignUpMode((current) => !current);
                }}
                activeOpacity={0.7}
              >
                <Text className="text-sm font-black text-emerald-600 underline ml-0.5">
                  {isSignUpMode ? 'Log in' : 'Sign up'}
                </Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        {/* 3 Compact Feature Badges Row */}
        <View className="flex-row items-center justify-between space-x-2">
          {/* Badge 1: Verified Properties */}
          <View className="flex-1 bg-emerald-50/70 border border-emerald-100/70 rounded-2xl p-2 items-center mr-1 shadow-2xs">
            <ShieldCheck size={18} color="#10b981" />
            <Text className="text-[10px] font-bold text-slate-800 text-center leading-tight mt-1">
              Verified{'\n'}Properties
            </Text>
          </View>

          {/* Badge 2: Trusted Brokers */}
          <View className="flex-1 bg-emerald-50/70 border border-emerald-100/70 rounded-2xl p-2 items-center mx-1 shadow-2xs">
            <Building2 size={18} color="#10b981" />
            <Text className="text-[10px] font-bold text-slate-800 text-center leading-tight mt-1">
              Trusted{'\n'}Brokers
            </Text>
          </View>

          {/* Badge 3: Better Investments */}
          <View className="flex-1 bg-emerald-50/70 border border-emerald-100/70 rounded-2xl p-2 items-center ml-1 shadow-2xs">
            <TrendingUp size={18} color="#10b981" />
            <Text className="text-[10px] font-bold text-slate-800 text-center leading-tight mt-1">
              Better{'\n'}Investments
            </Text>
          </View>
        </View>

        {/* Terms & Conditions Footer */}
        <View className="mt-2.5 items-center">
          <Text className="text-[9px] text-slate-400 text-center leading-relaxed">
            By continuing, you agree to our{' '}
            <Text className="text-emerald-600 font-semibold underline">Terms & Conditions</Text>
            {' '}and{' '}
            <Text className="text-emerald-600 font-semibold underline">Privacy Policy</Text>.
          </Text>
        </View>
      </View>
        </View>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
  );
};
