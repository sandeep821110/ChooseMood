import { Text, View, TextInput, TouchableOpacity, ActivityIndicator, Alert, ScrollView, SafeAreaView, Modal } from 'react-native'
import React, { useState, useEffect, useCallback } from 'react'
import axios from 'axios'
import storage from '../utils/storage'
import tw from 'twrnc'
import Icon from 'react-native-vector-icons/Ionicons'
import { API } from '../utils/config'
import ClothAnimation from './ClothAnimation'

interface SignUpProps {
  navigation: any;
  onLoginSuccess: () => void;
}

const SignUp: React.FC<SignUpProps> = ({ navigation, onLoginSuccess }) => {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [loading, setLoading] = useState(false)
  const [otpSent, setOtpSent] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)

  const axiosInstanceRef = React.useRef(axios.create({
    baseURL: API.AUTH,
    timeout: 15000,
    headers: { 'Content-Type': 'application/json' },
  }));

  const processAuthResult = async (res: any) => {
    const token = res.data.accessToken || res.data.token || res.data.jwt;
    if (!token) { Alert.alert('Error', 'No token in response'); return; }
    await storage.setStringAsync('token', token);
    await storage.setBoolAsync('isAuthenticated', true);
    const refreshToken = res.data.refreshToken;
    if (refreshToken) await storage.setStringAsync('refreshToken', refreshToken);
    const user = res.data.user;
    const userName = user?.name || name;
    const userEmail = user?.email || email;
    await storage.setStringAsync('userName', userName);
    await storage.setStringAsync('userEmail', userEmail);
    setShowSuccess(true);
  };

  const handleAnimationFinish = useCallback(() => {
    onLoginSuccess();
  }, [onLoginSuccess]);

  const verifyOtp = useCallback(async () => {
    if (!otp) return;
    setLoading(true);
    try {
      const res = await axiosInstanceRef.current.post('/verify-otp', {
        email: email.trim().toLowerCase(), otp,
      });
      await processAuthResult(res);
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'Invalid OTP');
      setOtp('');
    } finally {
      setLoading(false);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otp, email, name]);

  useEffect(() => {
    if (otp.length === 6 && otpSent && !loading) verifyOtp();
  }, [otp, loading, otpSent, verifyOtp]);

  const sendOtpSignup = async () => {
    if (!name || !email) { Alert.alert('Error', 'Please fill name and email'); return; }
    setLoading(true);
    try {
      await axiosInstanceRef.current.post('/signup', { name: name.trim(), email: email.trim().toLowerCase() });
      setOtpSent(true);
      Alert.alert('Success', 'OTP sent to your email');
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.message || 'Failed to sign up');
    } finally {
      setLoading(false);
    }
  };

  const resendOtp = async () => {
    setLoading(true);
    try {
      await axiosInstanceRef.current.post('/resend-otp', { email: email.trim().toLowerCase() });
      Alert.alert('Success', 'OTP Resent');
    } catch { Alert.alert('Error', 'Failed to resend OTP');
    } finally { setLoading(false); }
  };

  return (
    <SafeAreaView style={tw`flex-1 bg-rose-500`}>
      <Modal visible={showSuccess} transparent animationType="fade" statusBarTranslucent>
        <ClothAnimation
          title="Account Created!"
          onFinish={handleAnimationFinish}
        />
      </Modal>

      <ScrollView contentContainerStyle={tw`flex-grow justify-center p-5`}>
        <View style={tw`bg-white p-8 rounded-3xl shadow-lg`}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={tw`absolute top-6 left-6`}>
            <Icon name="arrow-back" size={24} color="#374151" />
          </TouchableOpacity>

          <Text style={tw`text-3xl font-black text-gray-900 text-center mt-4`}>Create Account</Text>
          <Text style={tw`text-base text-gray-500 text-center mb-8 mt-1 font-medium`}>Join us today!</Text>

          {!otpSent ? (
            <>
              <View style={tw`mb-4`}>
                <Text style={tw`text-sm font-bold text-gray-700 mb-2 ml-1`}>Full Name</Text>
                <TextInput placeholder="John Doe" value={name} onChangeText={setName} style={tw`bg-white rounded-2xl p-4 text-base border border-slate-200 text-gray-900`} />
              </View>
              <View style={tw`mb-6`}>
                <Text style={tw`text-sm font-bold text-gray-700 mb-2 ml-1`}>Email Address</Text>
                <TextInput placeholder="example@mail.com" value={email} onChangeText={setEmail} style={tw`bg-white rounded-2xl p-4 text-base border border-slate-200 text-gray-900`} keyboardType="email-address" autoCapitalize="none" />
              </View>
              <TouchableOpacity style={tw`${loading ? 'bg-rose-300' : 'bg-rose-500'} rounded-2xl p-4 items-center shadow-md shadow-rose-500/30`} onPress={sendOtpSignup} disabled={loading}>
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={tw`text-white text-lg font-black uppercase tracking-widest`}>Sign Up</Text>}
              </TouchableOpacity>
            </>
          ) : (
            <>
              <View style={tw`items-center mb-6`}>
                <View style={tw`bg-rose-100 p-4 rounded-full mb-4`}>
                  <Icon name="mail-open-outline" size={40} color="#7C3AED" />
                </View>
                <Text style={tw`text-gray-600 text-center px-4`}>We've sent a code to <Text style={tw`font-bold text-gray-900`}>{email}</Text></Text>
              </View>
              <TextInput placeholder="000000" value={otp} onChangeText={setOtp} style={tw`bg-white rounded-2xl p-4 text-2xl mb-6 border border-slate-200 text-gray-900 text-center tracking-widest font-black`} keyboardType="number-pad" maxLength={6} autoFocus={true} />
              <TouchableOpacity style={tw`${loading ? 'bg-rose-300' : 'bg-rose-500'} rounded-2xl p-4 items-center shadow-md shadow-rose-500/30`} onPress={verifyOtp} disabled={loading}>
                {loading ? <ActivityIndicator color="#fff" /> : <Text style={tw`text-white text-lg font-black uppercase tracking-widest`}>Verify OTP</Text>}
              </TouchableOpacity>
              <View style={tw`flex-row justify-between mt-6 px-1`}>
                <TouchableOpacity onPress={resendOtp} disabled={loading}><Text style={tw`text-rose-500 font-bold`}>Resend Code</Text></TouchableOpacity>
                <TouchableOpacity onPress={() => setOtpSent(false)} disabled={loading}><Text style={tw`text-gray-500 font-bold`}>Edit Details</Text></TouchableOpacity>
              </View>
            </>
          )}

          <TouchableOpacity onPress={() => navigation.navigate('Login')} style={tw`mt-8`}>
            <Text style={tw`text-center text-gray-500`}>Already have an account? <Text style={tw`text-rose-500 font-bold`}>Login</Text></Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

export default SignUp
