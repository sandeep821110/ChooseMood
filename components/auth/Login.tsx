import { Text, View, TextInput, TouchableOpacity, ActivityIndicator, Alert, Modal } from 'react-native'
import React, { useState, useEffect, useCallback } from 'react'
import { useNavigation } from '@react-navigation/native'
import axios from 'axios'
import storage from '../utils/storage'
import { jwtDecode } from 'jwt-decode'
import tw from 'twrnc'
import { API } from '../utils/config'
import ClothAnimation from './ClothAnimation'

interface LoginProps {
  onLoginSuccess: () => void;
  navigation?: any;
}

const getAxiosInstance = () => axios.create({
  baseURL: API.AUTH,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
});

const Login: React.FC<LoginProps> = ({ onLoginSuccess, navigation }) => {
  const defaultNav = useNavigation<any>();
  const nav = navigation || defaultNav;
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [loading, setLoading] = useState(false)
  const [otpSent, setOtpSent] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const verifyingRef = React.useRef(false)

  const axiosInstanceRef = React.useRef(getAxiosInstance());

  const processAuthResult = async (res: any) => {
    const token = res.data.accessToken || res.data.token || res.data.jwt;
    if (!token) {
      Alert.alert('Error', 'Token not found in server response');
      return;
    }

    await storage.setStringAsync('token', token);
    await storage.setBoolAsync('isAuthenticated', true);
    const refreshToken = res.data.refreshToken;
    if (refreshToken) await storage.setStringAsync('refreshToken', refreshToken);

    try {
      const decoded: any = jwtDecode(token);
      const user = res.data.user;
      const name = user?.name || decoded.name || 'User';
      const userEmail = user?.email || decoded.email || email;
      const userId = user?._id || user?.id || decoded.id || decoded.sub || '';

      await storage.setStringAsync('userName', name);
      await storage.setStringAsync('userEmail', userEmail);
      await storage.setStringAsync('userId', userId);
    } catch {
      const user = res.data.user;
      await storage.setStringAsync('userName', user?.name || 'User');
      await storage.setStringAsync('userEmail', user?.email || email);
    }

    setShowSuccess(true);
  };

  const handleAnimationFinish = useCallback(() => {
    onLoginSuccess();
  }, [onLoginSuccess]);

  const verifyOtp = useCallback(async () => {
    if (!otp || verifyingRef.current) return;
    verifyingRef.current = true;
    setLoading(true);
    try {
      const res = await axiosInstanceRef.current.post('/verify-otp', {
        email: email.trim().toLowerCase(), otp,
      });
      await processAuthResult(res);
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || error.message || 'Invalid OTP');
      setOtp('');
    } finally {
      setLoading(false);
      verifyingRef.current = false;
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otp, email]);

  useEffect(() => {
    if (otp.length === 6 && otpSent && !loading && !verifyingRef.current) verifyOtp();
  }, [otp, loading, otpSent, verifyOtp]);

  const sendOtp = async () => {
    if (!email) { Alert.alert('Error', 'Please enter your email'); return; }
    setLoading(true);
    try {
      await axiosInstanceRef.current.post('/login', { email: email.trim().toLowerCase() });
      setOtpSent(true);
      Alert.alert('Success', 'OTP sent to your email');
    } catch (error: any) {
      const msg = error.response?.data?.message || error.message || 'Failed to send OTP';
      Alert.alert('Error', msg);
    } finally {
      setLoading(false);
    }
  };

  const resendOtp = async () => {
    setLoading(true);
    try {
      await axiosInstanceRef.current.post('/resend-otp', { email: email.trim().toLowerCase() });
      Alert.alert('Success', 'OTP resent successfully');
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'Failed to resend OTP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={tw`flex-1 justify-center p-5 bg-rose-500`}>
      <Modal visible={showSuccess} transparent animationType="fade" statusBarTranslucent>
        <ClothAnimation
          title="Welcome Back!"
          onFinish={handleAnimationFinish}
        />
      </Modal>

      <View style={tw`bg-white p-8 rounded-3xl shadow-lg`}>
        <Text style={tw`text-3xl font-black text-gray-900 text-center`}>Welcome Back</Text>
        <Text style={tw`text-base text-gray-500 text-center mb-8 mt-1 font-medium`}>Login with OTP</Text>

        <TextInput
          placeholder="Email Address"
          value={email}
          onChangeText={setEmail}
          style={tw`bg-white rounded-2xl p-4 text-base mb-4 border border-slate-200 text-gray-900`}
          keyboardType="email-address"
          autoCapitalize="none"
          editable={!otpSent}
        />

        {!otpSent ? (
          <TouchableOpacity style={tw`${loading ? 'bg-rose-300' : 'bg-rose-500'} rounded-2xl p-4 items-center shadow-md shadow-rose-500/30`} onPress={sendOtp} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={tw`text-white text-lg font-black uppercase tracking-widest`}>Send OTP</Text>}
          </TouchableOpacity>
        ) : (
          <>
            <TextInput
              placeholder="Enter 6-digit OTP"
              value={otp}
              onChangeText={setOtp}
              style={tw`bg-white rounded-2xl p-4 text-base mb-4 border border-slate-200 text-gray-900 text-center tracking-widest font-black`}
              keyboardType="number-pad"
              maxLength={6}
              autoFocus={true}
            />
            <TouchableOpacity style={tw`${loading ? 'bg-rose-300' : 'bg-rose-500'} rounded-2xl p-4 items-center shadow-md shadow-rose-500/30`} onPress={verifyOtp} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={tw`text-white text-lg font-black uppercase tracking-widest`}>Verifying...</Text>}
            </TouchableOpacity>
            <View style={tw`flex-row justify-between mt-6 px-1`}>
              <TouchableOpacity onPress={resendOtp} disabled={loading}>
                <Text style={tw`text-rose-500 font-bold`}>Resend OTP</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => { setOtpSent(false); setOtp(''); }} disabled={loading}>
                <Text style={tw`text-gray-500 font-bold`}>Change Email</Text>
              </TouchableOpacity>
            </View>
          </>
        )}

        <TouchableOpacity onPress={() => nav.navigate('SignUp')} style={tw`mt-6`}>
          <Text style={tw`text-center text-gray-500`}>
            Don't have an account? <Text style={tw`text-rose-500 font-bold`}>Create One</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  )
}

export default Login
