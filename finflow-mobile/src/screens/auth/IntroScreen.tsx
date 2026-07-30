import React, { useState, useRef } from 'react'
import {
  View, Text, StyleSheet, Dimensions,
  TouchableOpacity, ScrollView, SafeAreaView, Platform
} from 'react-native'
import * as SecureStore from 'expo-secure-store'
import { useAuth } from '../../hooks/useauth'
import { useTheme } from '../../theme/ThemeContext'
import { fonts, RED } from '../../theme/color'

const { width: SCREEN_WIDTH } = Dimensions.get('window')

const SLIDES = [
  {
    emoji: '🚀',
    title: 'Welcome to FinFlow',
    subtitle: 'Automated expense tracking with zero effort.',
    desc: 'FinFlow automates transaction entry. It scans your bank SMS logs using local AI to build a complete dashboard of your cash flow instantly.',
  },
  {
    emoji: '🔒',
    title: 'Privacy First',
    subtitle: 'Your personal data stays on your device.',
    desc: 'We value your trust. FinFlow does NOT upload or store raw bank SMS texts. Only the final structured transaction details (amount, category) are synchronized securely.',
  },
  {
    emoji: '🧪',
    title: 'Currently in Beta',
    subtitle: 'Actively improving every single day.',
    desc: 'Since we are in Beta, some AI categorizations might need adjustments. You can easily correct categories to help the parser learn and customize to your habits.',
  },
  {
    emoji: '⚡',
    title: 'Future Roadmap',
    subtitle: 'Coming soon to your dashboard.',
    desc: 'We are already working on direct bank API connectivity, automated PDF statement importing, recurring subscription trackers, and detailed investment overview pages.',
  },
]

export default function IntroScreen({ navigation }: any) {
  const { colors } = useTheme()
  const styles = createStyles(colors)
  const { user } = useAuth()
  const [activeSlide, setActiveSlide] = useState(0)
  const scrollRef = useRef<ScrollView>(null)

  const handleScroll = (event: any) => {
    const slide = Math.round(event.nativeEvent.contentOffset.x / SCREEN_WIDTH)
    if (slide !== activeSlide) {
      setActiveSlide(slide)
    }
  }

  const finishOnboarding = async () => {
    try {
      if (user?.id) {
        await SecureStore.setItemAsync(`hasSeenOnboarding_${user.id}`, 'true')
      }
      await SecureStore.setItemAsync('hasSeenOnboarding', 'true')
    } catch (err) {
      console.warn('[IntroScreen] Failed to save onboarding completion state:', err)
    }
    navigation.replace('SetupReviewTime')
  }

  const handleNext = () => {
    if (activeSlide < SLIDES.length - 1) {
      scrollRef.current?.scrollTo({
        x: (activeSlide + 1) * SCREEN_WIDTH,
        animated: true,
      })
    } else {
      finishOnboarding()
    }
  }

  const handleSkip = () => {
    finishOnboarding()
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header with Skip Button */}
      <View style={styles.header}>
        <View style={styles.betaBadge}>
          <Text style={styles.betaText}>BETA</Text>
        </View>
        {activeSlide < SLIDES.length - 1 && (
          <TouchableOpacity onPress={handleSkip} activeOpacity={0.7}>
            <Text style={styles.skipButton}>Skip</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Slide Carousel */}
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        style={styles.carousel}
      >
        {SLIDES.map((slide, index) => (
          <View key={index} style={styles.slideContainer}>
            <View style={styles.slideCard}>
              <Text style={styles.emoji}>{slide.emoji}</Text>
              <Text style={styles.title}>{slide.title}</Text>
              <Text style={styles.subtitle}>{slide.subtitle}</Text>
              <Text style={styles.desc}>{slide.desc}</Text>
            </View>
          </View>
        ))}
      </ScrollView>

      {/* Footer Area with Dots & Next Button */}
      <View style={styles.footer}>
        {/* Pagination Dots */}
        <View style={styles.pagination}>
          {SLIDES.map((_, index) => (
            <View
              key={index}
              style={[
                styles.dot,
                activeSlide === index ? styles.dotActive : styles.dotInactive,
              ]}
            />
          ))}
        </View>

        {/* Action Button */}
        <TouchableOpacity style={styles.btn} onPress={handleNext} activeOpacity={0.8}>
          <Text style={styles.btnText}>
            {activeSlide === SLIDES.length - 1 ? 'Get Started' : 'Next'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  )
}

const createStyles = (colors: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'android' ? 40 : 16,
    height: 80,
  },
  betaBadge: {
    backgroundColor: RED + '15',
    borderWidth: 1,
    borderColor: RED + '40',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  betaText: {
    color: RED,
    fontSize: 10,
    fontWeight: '700',
    fontFamily: fonts.mono,
  },
  skipButton: {
    color: colors.mutedForeground,
    fontSize: 15,
    fontFamily: fonts.bodyMedium,
  },
  carousel: {
    flex: 1,
  },
  slideContainer: {
    width: SCREEN_WIDTH,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  slideCard: {
    width: '100%',
    backgroundColor: colors.card,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 32,
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.05,
        shadowRadius: 10,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  emoji: {
    fontSize: 64,
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.foreground,
    fontFamily: fonts.bodyBold,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    fontWeight: '600',
    color: RED,
    fontFamily: fonts.bodySemi,
    textAlign: 'center',
    marginBottom: 16,
  },
  desc: {
    fontSize: 14,
    lineHeight: 22,
    color: colors.mutedForeground,
    fontFamily: fonts.body,
    textAlign: 'center',
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: Platform.OS === 'ios' ? 40 : 32,
    gap: 20,
    alignItems: 'center',
  },
  pagination: {
    flexDirection: 'row',
    gap: 8,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  dotActive: {
    width: 24,
    backgroundColor: RED,
  },
  dotInactive: {
    width: 8,
    backgroundColor: colors.border,
  },
  btn: {
    width: '100%',
    backgroundColor: colors.foreground,
    borderRadius: 14,
    padding: 18,
    alignItems: 'center',
  },
  btnText: {
    color: colors.card,
    fontSize: 16,
    fontWeight: '600',
    fontFamily: fonts.bodyBold,
  },
})
