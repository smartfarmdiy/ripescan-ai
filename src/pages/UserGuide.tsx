import React from 'react';
import { motion } from 'motion/react';
import { 
  BookOpen, 
  Camera, 
  Search, 
  Info, 
  Thermometer, 
  HelpCircle,
  ChevronDown,
  Lightbulb,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

const UserGuide: React.FC = () => {
  const { t } = useLanguage();

  const sections = [
    {
      id: 'usage',
      title: t('guideScannerUsage'),
      description: t('guideScannerUsageDesc'),
      icon: Camera,
      color: 'text-blue-500',
      bgColor: 'bg-blue-50',
      content: [
        { q: t('faqQ1'), a: t('faqA1') },
        { 
          title: 'Best Practices',
          items: [
            'Use natural light whenever possible.',
            'Keep the lens clean and free of smudges.',
            'Ensure the fruit is the main focus of the frame.',
            'For batch scanning, space fruits evenly.'
          ]
        }
      ]
    },
    {
      id: 'interpreting',
      title: t('guideInterpreting'),
      description: t('guideInterpretingDesc'),
      icon: Search,
      color: 'text-emerald-500',
      bgColor: 'bg-emerald-50',
      content: [
        { q: t('faqQ2'), a: t('faqA2') },
        { q: t('faqQ3'), a: t('faqA3') },
        { 
          title: 'Status Indicators',
          items: [
            'Unripe: Firm texture, usually greenish or pale color.',
            'Ripe: Optimal color and texture, ready for consumption.',
            'Overripe: Softening texture, deep color, may have spots.',
            'Damaged: Visible bruising or structural issues detected.'
          ]
        }
      ]
    },
    {
      id: 'storage',
      title: t('guideStorage'),
      description: t('guideStorageDesc'),
      icon: Thermometer,
      color: 'text-orange-500',
      bgColor: 'bg-orange-50',
      content: [
        { title: 'General Tips', items: [t('storageTip1'), t('storageTip2'), t('storageTip3')] },
        {
          title: 'Temperature Guide',
          items: [
            'Countertop: Bananas, citrus, melons (until cut).',
            'Refrigerator: Berries, grapes, cut fruits, ripe stone fruits.',
            'Cool/Dark Place: Apples (for long term), potatoes, onions.'
          ]
        }
      ]
    }
  ];

  const faqs = [
    { q: t('faqQ4'), a: t('faqA4') },
    { q: t('faqQ5'), a: t('faqA5') },
    { q: t('faqQ6'), a: t('faqA6') },
  ];

  return (
    <div className="min-h-screen bg-slate-50 pt-20 pb-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="inline-flex items-center justify-center p-3 bg-indigo-100 rounded-2xl mb-4">
            <BookOpen className="w-8 h-8 text-indigo-600" />
          </div>
          <h1 className="text-4xl font-bold text-slate-900 mb-4">{t('guideTitle')}</h1>
          <p className="text-lg text-slate-600 max-w-2xl mx-auto">
            {t('guideSubtitle')}
          </p>
        </motion.div>

        {/* Quick Navigation */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
          {sections.map((section, idx) => (
            <motion.a
              key={section.id}
              href={`#${section.id}`}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              className="group p-6 bg-white rounded-2xl shadow-sm border border-slate-100 hover:shadow-md hover:border-indigo-100 transition-all text-center"
            >
              <div className={`inline-flex items-center justify-center p-3 ${section.bgColor} rounded-xl mb-4 group-hover:scale-110 transition-transform`}>
                <section.icon className={`w-6 h-6 ${section.color}`} />
              </div>
              <h3 className="text-lg font-semibold text-slate-900 mb-2">{section.title}</h3>
              <p className="text-sm text-slate-500">{section.description}</p>
            </motion.a>
          ))}
        </div>

        {/* Sections */}
        <div className="space-y-16">
          {sections.map((section, idx) => (
            <motion.section
              key={section.id}
              id={section.id}
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              className="scroll-mt-24"
            >
              <div className="flex items-center gap-4 mb-8">
                <div className={`p-2 ${section.bgColor} rounded-lg`}>
                  <section.icon className={`w-6 h-6 ${section.color}`} />
                </div>
                <h2 className="text-2xl font-bold text-slate-900">{section.title}</h2>
              </div>

              <div className="grid grid-cols-1 gap-6">
                {section.content.map((item, i) => (
                  <div key={`section-content-${section.id}-${i}`} className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
                    {'q' in item ? (
                      <>
                        <h4 className="flex items-center gap-2 text-lg font-semibold text-slate-900 mb-3">
                          <HelpCircle className="w-5 h-5 text-indigo-500" />
                          {item.q}
                        </h4>
                        <p className="text-slate-600 leading-relaxed">{item.a}</p>
                      </>
                    ) : (
                      <>
                        <h4 className="flex items-center gap-2 text-lg font-semibold text-slate-900 mb-4">
                          <Lightbulb className="w-5 h-5 text-amber-500" />
                          {item.title}
                        </h4>
                        <ul className="space-y-3">
                          {item.items.map((li, j) => (
                            <li key={`section-content-${section.id}-${i}-item-${j}`} className="flex items-start gap-3 text-slate-600">
                              <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                              {li}
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </motion.section>
          ))}
        </div>

        {/* FAQ Section */}
        <motion.section 
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="mt-20 pt-20 border-t border-slate-200"
        >
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-slate-900 mb-4">Frequently Asked Questions</h2>
            <p className="text-slate-600">Quick answers to common questions about RipeScan AI.</p>
          </div>

          <div className="space-y-4">
            {faqs.map((faq, idx) => (
              <details key={`faq-${idx}`} className="group bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                <summary className="flex items-center justify-between p-6 cursor-pointer hover:bg-slate-50 transition-colors list-none">
                  <span className="text-lg font-semibold text-slate-900 pr-4">{faq.q}</span>
                  <ChevronDown className="w-5 h-5 text-slate-400 group-open:rotate-180 transition-transform" />
                </summary>
                <div className="px-6 pb-6 text-slate-600 border-t border-slate-50 pt-4">
                  {faq.a}
                </div>
              </details>
            ))}
          </div>
        </motion.section>

        {/* Help Banner */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="mt-20 p-8 bg-indigo-600 rounded-3xl text-center text-white relative overflow-hidden"
        >
          <div className="relative z-10">
            <h3 className="text-2xl font-bold mb-2">Still have questions?</h3>
            <p className="text-indigo-100 mb-6">Our support team is here to help you get the most out of RipeScan AI.</p>
            <button className="px-8 py-3 bg-white text-indigo-600 font-bold rounded-xl hover:bg-indigo-50 transition-colors">
              Contact Support
            </button>
          </div>
          {/* Decorative elements */}
          <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/2 w-64 h-64 bg-indigo-500 rounded-full blur-3xl opacity-50" />
          <div className="absolute bottom-0 left-0 translate-y-1/2 -translate-x-1/2 w-64 h-64 bg-indigo-400 rounded-full blur-3xl opacity-50" />
        </motion.div>
      </div>
    </div>
  );
};

export default UserGuide;
