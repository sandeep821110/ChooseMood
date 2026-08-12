import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, KeyboardAvoidingView, ScrollView, Alert, Platform } from 'react-native'
import React, { useState } from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'
import tw from 'twrnc'
import Icon from 'react-native-vector-icons/Ionicons'
import { useNavigation } from '@react-navigation/native'
import api from '../utils/api'
import { API } from '../utils/config'

interface PincodeData {
  _id: string;
  pincode: string;
  city: string;
  state: string;
  isServiceable: boolean;
}

const PincodeScreen = () => {
  const navigation = useNavigation<any>();
  const [pincode, setPincode] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PincodeData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleVerify = async (manualPincode?: string) => {
    const codeToVerify = manualPincode || pincode;

    if (codeToVerify.length !== 6) {
      if (!manualPincode) {
        Alert.alert('Invalid Pincode', 'Please enter a valid 6-digit pincode');
      }
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await api.get(`${API.PINCODE}/${codeToVerify}`);

      if (response.data) {
        setResult(response.data);
      } else {
        setError('Pincode details not found');
      }
    } catch (err: any) {
      console.error('Pincode Error:', err);
      if (err.response?.status === 404) {
        setError('Sorry, we do not deliver to this pincode yet.');
      } else {
        setError('Something went wrong. Please try again later.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={tw`flex-1 bg-white`} edges={['top']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={tw`flex-1`}
      >
        {/* Header */}
        <View style={tw`px-6 py-5 flex-row items-center border-b border-gray-50`}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={tw`bg-gray-100 p-2 rounded-xl mr-4`}
          >
            <Icon name="chevron-back" size={24} color="#1F2937" />
          </TouchableOpacity>
          <View>
            <Text style={tw`text-2xl font-black text-gray-900`}>Check Availability</Text>
            <Text style={tw`text-gray-400 text-xs font-bold`}>Enter pincode to check delivery service</Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={tw`p-6`}>
          {/* Input Section */}
          <View style={tw`bg-gray-50 p-6 rounded-[32px] border border-gray-100 mb-8`}>
            <Text style={tw`text-gray-900 font-black text-lg mb-4`}>Delivery Pincode</Text>

            <View style={tw`relative`}>
              <TextInput
                style={tw`bg-white border-2 ${error ? 'border-red-500' : 'border-gray-200'} rounded-2xl px-5 py-4 text-xl font-black text-gray-900 shadow-sm`}
                placeholder="Ex: 400001"
                placeholderTextColor="#9CA3AF"
                keyboardType="number-pad"
                maxLength={6}
                value={pincode}
                onChangeText={(val) => {
                  setPincode(val);
                  if (error) setError(null);
                  if (val.length === 6) {
                    handleVerify(val);
                  }
                }}
              />
              <View style={tw`absolute right-5 top-4`}>
                <Icon name="location" size={24} color="#7C3AED" />
              </View>
            </View>

            <TouchableOpacity
              onPress={() => handleVerify()}
              disabled={loading || pincode.length !== 6}
              style={tw`mt-6 ${loading || pincode.length !== 6 ? 'bg-gray-300' : 'bg-rose-500'} py-5 rounded-2xl shadow-lg shadow-rose-500/30 items-center justify-center flex-row`}
            >
              {loading ? (
                <ActivityIndicator color="white" />
              ) : (
                <>
                  <Text style={tw`text-white text-lg font-black uppercase tracking-widest mr-2`}>Verify Pincode</Text>
                  <Icon name="checkmark-circle-outline" size={24} color="white" />
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* Result Section */}
          {result && (
            <View style={tw`bg-rose-50 p-8 rounded-[40px] border border-rose-100 shadow-sm items-center`}>
              <View style={tw`bg-white p-4 rounded-full mb-4 shadow-sm`}>
                <Icon name="map-outline" size={40} color="#7C3AED" />
              </View>

              <Text style={tw`text-rose-500 font-black text-xs uppercase tracking-widest mb-1`}>Location Found</Text>
              <Text style={tw`text-gray-900 text-2xl font-black text-center mb-1`}>{result.city}</Text>
              <Text style={tw`text-gray-500 font-bold text-base mb-6`}>{result.state}</Text>

              <View style={tw`flex-row items-center bg-green-100 px-4 py-2 rounded-xl mb-6`}>
                <Icon name="flash" size={16} color="#059669" style={tw`mr-2`} />
                <Text style={tw`text-green-700 font-black text-sm uppercase`}>Express Delivery Available</Text>
              </View>

              <TouchableOpacity
                onPress={() => {
                   Alert.alert('Success', `Delivery set to ${result.city}`);
                   navigation.goBack();
                }}
                style={tw`w-full bg-gray-900 py-4 rounded-2xl items-center shadow-md`}
              >
                <Text style={tw`text-white font-black uppercase tracking-widest`}>Proceed with this location</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Error Section */}
          {error && (
            <View style={tw`bg-red-50 p-8 rounded-[40px] border border-red-100 shadow-sm items-center`}>
              <View style={tw`bg-white p-4 rounded-full mb-4 shadow-sm`}>
                <Icon name="alert-circle-outline" size={40} color="#EF4444" />
              </View>
              <Text style={tw`text-red-600 font-black text-xs uppercase tracking-widest mb-2`}>Out of Reach</Text>
              <Text style={tw`text-gray-900 text-lg font-bold text-center leading-6`}>
                {error}
              </Text>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

export default PincodeScreen
