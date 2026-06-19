import React, { useState, useEffect, useCallback } from 'react'
import { Text, View, TextInput, TouchableOpacity, ActivityIndicator, Alert, ScrollView, SafeAreaView, StyleSheet } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { useDispatch, useSelector } from 'react-redux'
import { AppDispatch, RootState } from '../../redux/store'
import { changePasswordThunk, listSessionsThunk, revokeSessionThunk, revokeAllSessionsThunk, logoutUser } from '../../redux/authSlice'
import tw from 'twrnc'
import Header from '../Header'

const SecurityScreen = () => {
  const navigation = useNavigation<any>()
  const dispatch = useDispatch<AppDispatch>()
  const { sessions, sessionsLoading, passwordChangeSuccess, loading } = useSelector((state: RootState) => state.auth)

  const [activeTab, setActiveTab] = useState<'password' | 'sessions'>('password')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [revokeConfirm, setRevokeConfirm] = useState<string | null>(null)
  const [revokingId, setRevokingId] = useState<string | null>(null)

  useEffect(() => {
    if (passwordChangeSuccess) {
      Alert.alert('Success', 'Password changed! Logging out...')
      setTimeout(() => { dispatch(logoutUser()) }, 2000)
    }
  }, [passwordChangeSuccess, dispatch])

  useEffect(() => {
    if (activeTab === 'sessions') dispatch(listSessionsThunk())
  }, [activeTab, dispatch])

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword) { Alert.alert('Error', 'Fill all fields'); return }
    if (newPassword.length < 8) { Alert.alert('Error', 'Password must be 8+ chars'); return }
    dispatch(changePasswordThunk({ currentPassword, newPassword }))
  }

  const handleRevoke = async (jti: string) => {
    setRevokingId(jti)
    await dispatch(revokeSessionThunk(jti))
    setRevokeConfirm(null)
    setRevokingId(null)
  }

  const handleRevokeAll = () => {
    Alert.alert('Revoke All', 'Revoke all other sessions?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Confirm', onPress: () => dispatch(revokeAllSessionsThunk()) },
    ])
  }

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', onPress: () => dispatch(logoutUser()) },
    ])
  }

  return (
    <SafeAreaView style={tw`flex-1 bg-gray-50`}>
      <Header title="Security" showBack onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={tw`p-5`}>
        <View style={tw`flex-row bg-gray-100 rounded-2xl p-1 mb-6`}>
          <TouchableOpacity
            onPress={() => setActiveTab('password')}
            style={tw`flex-1 py-2 rounded-xl ${activeTab === 'password' ? 'bg-white shadow' : ''}`}
          >
            <Text style={tw`text-center font-bold ${activeTab === 'password' ? 'text-blue-600' : 'text-gray-500'}`}>Password</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setActiveTab('sessions')}
            style={tw`flex-1 py-2 rounded-xl ${activeTab === 'sessions' ? 'bg-white shadow' : ''}`}
          >
            <Text style={tw`text-center font-bold ${activeTab === 'sessions' ? 'text-blue-600' : 'text-gray-500'}`}>Sessions</Text>
          </TouchableOpacity>
        </View>

        {activeTab === 'password' ? (
          <View style={tw`bg-white p-6 rounded-3xl shadow`}>
            <Text style={tw`text-lg font-bold text-gray-900 mb-4`}>Change Password</Text>
            <TextInput
              placeholder="Current Password"
              value={currentPassword}
              onChangeText={setCurrentPassword}
              style={tw`bg-gray-100 rounded-2xl p-4 text-base mb-4 text-gray-900`}
              secureTextEntry
            />
            <TextInput
              placeholder="New Password (min 8)"
              value={newPassword}
              onChangeText={setNewPassword}
              style={tw`bg-gray-100 rounded-2xl p-4 text-base mb-6 text-gray-900`}
              secureTextEntry
            />
            <TouchableOpacity
              style={tw`${loading ? 'bg-blue-300' : 'bg-blue-600'} rounded-2xl p-4 items-center`}
              onPress={handleChangePassword}
              disabled={loading}
            >
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={tw`text-white font-bold text-lg`}>Change Password</Text>}
            </TouchableOpacity>
          </View>
        ) : (
          <View style={tw`bg-white p-6 rounded-3xl shadow`}>
            <View style={tw`flex-row justify-between items-center mb-4`}>
              <Text style={tw`text-lg font-bold text-gray-900`}>Active Sessions ({sessions.length})</Text>
              {sessions.length > 1 && (
                <TouchableOpacity onPress={handleRevokeAll}>
                  <Text style={tw`text-red-500 font-bold text-sm`}>Revoke All</Text>
                </TouchableOpacity>
              )}
            </View>
            {sessionsLoading ? (
              <ActivityIndicator style={tw`py-8`} />
            ) : sessions.length === 0 ? (
              <Text style={tw`text-center py-8 text-gray-400`}>No sessions</Text>
            ) : (
              sessions.map((s: any) => (
                <View key={s.jti} style={tw`${s.isCurrent ? 'bg-blue-50 border-blue-200' : 'bg-gray-50 border-gray-200'} rounded-2xl p-4 mb-3 border`}>
                  <View style={tw`flex-row justify-between items-center`}>
                    <View style={tw`flex-1 mr-2`}>
                      <Text style={tw`font-bold text-sm text-gray-900`}>
                        {s.device || s.userAgent || 'Unknown'}
                        {s.isCurrent && <Text style={tw`text-blue-600 text-xs ml-1`}>(Current)</Text>}
                      </Text>
                      <Text style={tw`text-xs text-gray-500`}>{s.ip || '?'} · {s.expiresIn ? `${Math.round(s.expiresIn / 60)}m left` : 'No expiry'}</Text>
                    </View>
                    {!s.isCurrent && (
                      revokeConfirm === s.jti ? (
                        <View style={tw`flex-row gap-2`}>
                          <TouchableOpacity onPress={() => handleRevoke(s.jti)} style={tw`bg-red-500 px-3 py-1 rounded-lg`} disabled={revokingId === s.jti}>
                            {revokingId === s.jti ? <ActivityIndicator color="#fff" size="small" /> : <Text style={tw`text-white text-xs font-bold`}>Yes</Text>}
                          </TouchableOpacity>
                          <TouchableOpacity onPress={() => setRevokeConfirm(null)} style={tw`bg-gray-300 px-3 py-1 rounded-lg`}>
                            <Text style={tw`text-gray-700 text-xs font-bold`}>No</Text>
                          </TouchableOpacity>
                        </View>
                      ) : (
                        <TouchableOpacity onPress={() => setRevokeConfirm(s.jti)}>
                          <Text style={tw`text-red-500 text-xs font-bold`}>Revoke</Text>
                        </TouchableOpacity>
                      )
                    )}
                  </View>
                </View>
              ))
            )}
          </View>
        )}

        <TouchableOpacity onPress={handleLogout} style={tw`mt-6 p-4 rounded-2xl border border-red-300 items-center`}>
          <Text style={tw`text-red-500 font-bold text-lg`}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  )
}

export default SecurityScreen
