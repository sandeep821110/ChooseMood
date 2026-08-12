import React, { useState, useEffect, useCallback } from 'react'
import { Text, View, TouchableOpacity, ActivityIndicator, Alert, ScrollView, SafeAreaView } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import { useDispatch, useSelector } from 'react-redux'
import { AppDispatch, RootState } from '../../redux/store'
import { listSessionsThunk, revokeSessionThunk, revokeAllSessionsThunk, logoutUser } from '../../redux/authSlice'
import tw from 'twrnc'
import Header from '../Header'

const SecurityScreen = () => {
  const navigation = useNavigation<any>()
  const dispatch = useDispatch<AppDispatch>()
  const { sessions, sessionsLoading } = useSelector((state: RootState) => state.auth)

  const [revokeConfirm, setRevokeConfirm] = useState<string | null>(null)
  const [revokingId, setRevokingId] = useState<string | null>(null)

  useEffect(() => {
    dispatch(listSessionsThunk())
  }, [dispatch])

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
              <View key={s.jti} style={tw`${s.isCurrent ? 'bg-rose-50 border-rose-200' : 'bg-gray-50 border-gray-200'} rounded-2xl p-4 mb-3 border`}>
                <View style={tw`flex-row justify-between items-center`}>
                  <View style={tw`flex-1 mr-2`}>
                    <Text style={tw`font-bold text-sm text-gray-900`}>
                      {s.device || s.userAgent || 'Unknown'}
                      {s.isCurrent && <Text style={tw`text-rose-500 text-xs ml-1`}>(Current)</Text>}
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

        <TouchableOpacity onPress={handleLogout} style={tw`mt-6 p-4 rounded-2xl border border-red-300 items-center`}>
          <Text style={tw`text-red-500 font-bold text-lg`}>Logout</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  )
}

export default SecurityScreen
