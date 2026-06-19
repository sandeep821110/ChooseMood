import { Text, View, ScrollView } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import React from 'react'
import tw from 'twrnc'
import Icon from 'react-native-vector-icons/Ionicons'

const TermsOfServiceScreen = () => {
  return (
    <SafeAreaView style={tw`flex-1 bg-white`} edges={['top']}>
      <View style={tw`px-5 pt-4 pb-2 flex-row items-center gap-3`}>
        <Icon name="document-text-outline" size={28} color="#3B82F6" />
        <Text style={tw`text-2xl font-black text-gray-900`}>Terms of Service</Text>
      </View>
      <Text style={tw`text-gray-400 text-xs px-5 mb-4`}>Last updated: May 24, 2026</Text>
      <ScrollView contentContainerStyle={tw`px-5 pb-10`} showsVerticalScrollIndicator={false}>
        <Section title="1. Acceptance">
          <Text style={tw`text-gray-700 text-sm leading-6`}>By using ChooseMood, you agree to these terms. If you do not agree, please do not use our services.</Text>
        </Section>

        <Section title="2. Account">
          {bullet('Provide accurate information during registration.')}
          {bullet('Keep your credentials confidential.')}
          {bullet('Notify us of unauthorized use immediately.')}
          {bullet('We may suspend fraudulent accounts.')}
        </Section>

        <Section title="3. Products & Pricing">
          {bullet('Descriptions and pricing subject to change.')}
          {bullet('We reserve the right to modify or discontinue products.')}
          {bullet('Pricing errors may result in order cancellation with full refund.')}
        </Section>

        <Section title="4. Orders & Payments">
          {bullet('Payments processed securely via Razorpay.')}
          {bullet('We accept UPI, cards, net banking, and COD.')}
          {bullet('Orders may be cancelled if stock is unavailable.')}
          {bullet('You agree to pay all charges including taxes and shipping.')}
        </Section>

        <Section title="5. User Conduct">
          {bullet('No unlawful use of the Platform.')}
          {bullet('No unauthorized access or interference.')}
          {bullet('No impersonation or false information.')}
        </Section>

        <Section title="6. Intellectual Property">
          <Text style={tw`text-gray-700 text-sm leading-6`}>All content is the property of ChooseMood and protected by applicable laws.</Text>
        </Section>

        <Section title="7. Limitation of Liability">
          <Text style={tw`text-gray-700 text-sm leading-6`}>ChooseMood's liability is limited to the amount paid for the product in question.</Text>
        </Section>

        <Section title="8. Governing Law">
          <Text style={tw`text-gray-700 text-sm leading-6`}>These terms are governed by the laws of India.</Text>
        </Section>

        <Section title="9. Contact">
          <Text style={tw`text-gray-700 text-sm leading-6`}>Email: support@choosemood.in</Text>
        </Section>
      </ScrollView>
    </SafeAreaView>
  )
}

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <View style={tw`mb-6`}>
    <Text style={tw`text-lg font-black text-gray-900 mb-2`}>{title}</Text>
    {children}
  </View>
)

const bullet = (text: string) => (
  <View key={text} style={tw`flex-row items-start mb-1.5`}>
    <Text style={tw`text-gray-400 mr-2 mt-0.5`}>•</Text>
    <Text style={tw`text-gray-700 text-sm flex-1 leading-5`}>{text}</Text>
  </View>
)

export default TermsOfServiceScreen
