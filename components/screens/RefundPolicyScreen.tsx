import { Text, View, ScrollView } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import React from 'react'
import tw from 'twrnc'
import Icon from 'react-native-vector-icons/Ionicons'

const RefundPolicyScreen = () => {
  return (
    <SafeAreaView style={tw`flex-1 bg-white`} edges={['top']}>
      <View style={tw`px-5 pt-4 pb-2 flex-row items-center gap-3`}>
        <Icon name="refresh-outline" size={28} color="#7C3AED" />
        <Text style={tw`text-2xl font-black text-gray-900`}>Refund & Return Policy</Text>
      </View>
      <Text style={tw`text-gray-400 text-xs px-5 mb-4`}>Last updated: May 24, 2026</Text>
      <ScrollView contentContainerStyle={tw`px-5 pb-10`} showsVerticalScrollIndicator={false}>
        <Section title="2-Day Refund Policy">
          <Text style={tw`text-amber-700 text-sm leading-6`}>Refunds are only applicable for damaged or defective products received. No returns or exchanges for change of mind. Notify us within 2 days of delivery.</Text>
        </Section>

        <Section title="1. Eligibility">
          {bullet('Product received is damaged or defective.')}
          {bullet('Wrong product was delivered.')}
          {bullet('Notify us within 2 days of delivery.')}
          {bullet('Photographic evidence must be provided.')}
        </Section>

        <Section title="2. Non-Returnable Items">
          {bullet('Innerwear, lingerie, swimwear.')}
          {bullet('Opened beauty products.')}
          {bullet('Customized items.')}
          {bullet('Sale/clearance products.')}
          {bullet('Items without original packaging/tags.')}
        </Section>

        <Section title="3. How to Request">
          <Text style={tw`text-gray-700 text-sm leading-6`}>Email support@choosemood.in with your order number and photos within 2 days. We respond within 24-48 hours.</Text>
        </Section>

        <Section title="4. Refund Timing">
          <Text style={tw`text-gray-700 text-sm leading-6 mb-2`}>All refunds require admin approval and are processed within <Text style={tw`font-bold`}>2 business days</Text> after approval.</Text>
          {bullet('Admin review: 24-48 hours.')}
          {bullet('Refund credit: 2 business days after admin approval.')}
          {bullet('UPI/Cards: 2 business days after processing.')}
          {bullet('COD: Bank transfer within 2 business days.')}
          {bullet('No refund processed without admin approval.')}
        </Section>

        <Section title="5. Shipping">
          {bullet('Free shipping on orders above ₹499.')}
          {bullet('Standard: 4-7 business days.')}
          {bullet('Express: 2-3 business days.')}
        </Section>

        <Section title="6. Cancellation">
          <Text style={tw`text-gray-700 text-sm leading-6`}>Orders can be cancelled within 24 hours of placement. Contact support immediately.</Text>
        </Section>

        <Section title="7. Contact">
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

export default RefundPolicyScreen
