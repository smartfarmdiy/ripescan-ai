import React, { useEffect } from 'react';
import Joyride, { Step, CallBackProps, STATUS } from 'react-joyride';
import { useLanguage } from '../contexts/LanguageContext';
import { useTheme } from '../contexts/ThemeContext';
import { useOnboarding } from '../contexts/OnboardingContext';

interface OnboardingTourProps {
  onComplete?: () => void;
}

export const OnboardingTour: React.FC<OnboardingTourProps> = ({ onComplete }) => {
  const { language } = useLanguage();
  const { theme } = useTheme();
  const { runTour, startTour, stopTour } = useOnboarding();

  useEffect(() => {
    const hasSeenTour = localStorage.getItem('hasSeenOnboardingTour');
    if (!hasSeenTour) {
      startTour();
    }
  }, [startTour]);

  const steps: Step[] = [
    {
      target: '#scanner-header',
      content: language === 'en' 
        ? 'Welcome to RipeScan! This is your mission control for fruit ripeness analysis.' 
        : 'ยินดีต้อนรับสู่ RipeScan! นี่คือศูนย์ควบคุมสำหรับการวิเคราะห์ความสุกของผลไม้ของคุณ',
      placement: 'bottom',
      disableBeacon: true,
    },
    {
      target: '#upload-button',
      content: language === 'en'
        ? 'Upload existing photos from your gallery to analyze them.'
        : 'อัปโหลดรูปภาพที่มีอยู่จากแกลเลอรีของคุณเพื่อวิเคราะห์',
      placement: 'top',
    },
    {
      target: '#camera-button',
      content: language === 'en'
        ? 'Or use your camera to scan fruits in real-time.'
        : 'หรือใช้กล้องของคุณเพื่อสแกนผลไม้แบบเรียลไทม์',
      placement: 'top',
    },
    {
      target: '#comparison-toggle',
      content: language === 'en'
        ? 'Switch to comparison mode to analyze two images side-by-side.'
        : 'สลับไปยังโหมดเปรียบเทียบเพื่อวิเคราะห์รูปภาพสองรูปพร้อมกัน',
      placement: 'bottom',
    },
    {
      target: '#settings-button',
      content: language === 'en'
        ? 'Adjust detection sensitivity and AI parameters here.'
        : 'ปรับความไวในการตรวจจับและพารามิเตอร์ AI ได้ที่นี่',
      placement: 'bottom',
    },
    {
      target: '#history-button',
      content: language === 'en'
        ? 'Access your previous scans and historical data anytime.'
        : 'เข้าถึงการสแกนก่อนหน้าและข้อมูลย้อนหลังของคุณได้ทุกเมื่อ',
      placement: 'bottom',
    },
  ];

  const handleJoyrideCallback = (data: CallBackProps) => {
    const { status } = data;
    const finishedStatuses: string[] = [STATUS.FINISHED, STATUS.SKIPPED];

    if (finishedStatuses.includes(status)) {
      stopTour();
      localStorage.setItem('hasSeenOnboardingTour', 'true');
      if (onComplete) onComplete();
    }
  };

  return (
    <Joyride
      callback={handleJoyrideCallback}
      continuous
      hideCloseButton
      run={runTour}
      scrollToFirstStep
      showProgress
      showSkipButton
      steps={steps}
      styles={{
        options: {
          arrowColor: '#18181b',
          backgroundColor: '#18181b',
          overlayColor: 'rgba(0, 0, 0, 0.75)',
          primaryColor: '#10b981',
          textColor: '#fff',
          zIndex: 1000,
        },
        tooltipContainer: {
          textAlign: 'left',
          borderRadius: '24px',
          padding: '12px',
          border: '1px solid rgba(255, 255, 255, 0.1)',
        },
        buttonNext: {
          backgroundColor: '#10b981',
          color: '#000',
          borderRadius: '12px',
          fontWeight: '900',
          textTransform: 'uppercase',
          fontSize: '12px',
          letterSpacing: '0.1em',
          padding: '10px 20px',
        },
        buttonBack: {
          color: '#71717a',
          marginRight: '10px',
          fontWeight: '700',
          fontSize: '12px',
          textTransform: 'uppercase',
        },
        buttonSkip: {
          color: '#71717a',
          fontSize: '12px',
          textTransform: 'uppercase',
          fontWeight: '700',
        },
      }}
      locale={{
        back: language === 'en' ? 'Back' : 'ย้อนกลับ',
        close: language === 'en' ? 'Close' : 'ปิด',
        last: language === 'en' ? 'Finish' : 'เสร็จสิ้น',
        next: language === 'en' ? 'Next' : 'ถัดไป',
        skip: language === 'en' ? 'Skip' : 'ข้าม',
      }}
    />
  );
};
