import React, { useState, useRef } from 'react';
import Modal from 'react-modal';
import AppModal from './AppModal';
import { Box, Flex, Heading, Image, Text } from '@theme-ui/components';
import i18next from 'i18next';
import { trackLanguageChange } from '../analytics';
import './modal.scss';

const customStyles: Modal.Styles = {
  overlay: {
    backgroundColor: 'rgba(54, 42, 28, 0.46)',
    zIndex: 100,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    position: 'relative',
    inset: 'auto',
    border: '2.5px solid #e4d8bc',
    borderRadius: '26px',
    padding: '0',
    maxWidth: '420px',
    width: '90%',
    backgroundColor: '#fffdf5',
    boxShadow: '0 5px 0 #e2d6b9, 0 18px 46px rgba(74, 56, 34, 0.24)',
    overflow: 'hidden',
    maxHeight: '82vh',
  },
};

const LANGUAGE_OPTIONS = [
  { value: 'en', label: 'English' },
  { value: 'zh-CN', label: '简体中文' },
  { value: 'zh-TW', label: '繁體中文' },
  { value: 'es-ES', label: 'Español' },
  { value: 'ja', label: '日本語' },
  { value: 'ko', label: '한국어' },
  { value: 'fr', label: 'Français' },
  { value: 'de', label: 'Deutsch' },
];

// Hardcoded restart messages so they display in the *selected* language,
// not the current UI language (which the user may not be able to read).
const RESTART_MESSAGES: Record<string, string> = {
  'en': 'Please reload the page for the language change to take effect.',
  'zh-CN': '请重新加载页面以使语言更改生效。',
  'zh-TW': '請重新載入頁面以使語言變更生效。',
  'es-ES': 'Por favor, recarga la página para que el cambio de idioma surta efecto.',
  'ja': '言語の変更を反映するにはページを再読み込みしてください。',
  'ko': '언어 변경을 적용하려면 페이지를 새로고침해 주세요.',
  'fr': 'Veuillez recharger la page pour appliquer le changement de langue.',
  'de': 'Bitte laden Sie die Seite neu, damit die Sprachänderung wirksam wird.',
};

const TRANSLATION_DISCLAIMER: Record<string, string> = {
  'zh-CN': '翻译可能有误，我使用了翻译工具。',
  'zh-TW': '翻譯可能有誤，我使用了翻譯工具。',
  'es-ES': 'Las traducciones pueden tener errores, usé una herramienta de traducción.',
  'ja': '翻訳に誤りがあるかもしれません、翻訳ツールを使用しました。',
  'ko': '번역에 실수가 있을 수 있어요, 번역 도구를 사용했거든요.',
  'fr': 'Les traductions peuvent contenir des erreurs, j\'ai utilisé un outil de traduction.',
  'de': 'Die Übersetzungen können Fehler enthalten, ich habe ein Übersetzungstool verwendet.',
};

function ModalSettings() {
  const [isOpen, setIsOpen] = useState(false);
  const [showRestart, setShowRestart] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const currentLang = localStorage.getItem('preferred_language') || i18next.language;

  const [restartMessage, setRestartMessage] = useState('');
  const [selectedLang, setSelectedLang] = useState(currentLang);

  const handleLanguageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const lang = e.target.value;
    trackLanguageChange(currentLang, lang);
    localStorage.setItem('preferred_language', lang);
    setRestartMessage(RESTART_MESSAGES[lang] || RESTART_MESSAGES['en']);
    setSelectedLang(lang);
    setShowRestart(true);
  };

  return (
    <>
      <button
        ref={buttonRef}
        id="settings-modal-button"
        style={{ display: 'none' }}
        onClick={() => setIsOpen(true)}
      />
      <AppModal
        isOpen={isOpen}
        onRequestClose={() => { setIsOpen(false); setShowRestart(false); }}
        style={customStyles}
        closeTimeoutMS={200}
        ariaHideApp={false}
      >
        <Flex
          sx={{
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            py: '14px',
            px: '20px',
            backgroundColor: '#f3ecd4',
            borderBottom: '2px dashed #e4d8bc',
          }}
        >
          <Image
            src="static/img/acnh/nook-passport.png"
            sx={{ width: 26, height: 26, objectFit: 'contain' }}
          />
          <Heading sx={{ textAlign: 'center', fontSize: '20px', color: '#433223' }}>
            {i18next.t('settings')}
          </Heading>
        </Flex>

        <Box sx={{ p: '22px 24px 26px' }}>
          <Flex sx={{ alignItems: 'center', justifyContent: 'space-between', gap: '12px', mb: 2 }}>
            <Flex sx={{ alignItems: 'center', gap: '8px' }}>
              <Image
                src="static/img/acnh/globe.png"
                sx={{ width: 24, height: 24, objectFit: 'contain' }}
              />
              <Text sx={{
                fontFamily: 'body',
                color: '#433223',
                fontSize: '15px',
                fontWeight: 'bold',
              }}>
                {i18next.t('settings_language')}
              </Text>
            </Flex>
            <select
              defaultValue={currentLang}
              onChange={handleLanguageChange}
              style={{
                fontFamily: 'var(--acnh-font, sans-serif)',
                fontSize: '14px',
                fontWeight: 700,
                padding: '7px 30px 7px 14px',
                borderRadius: '13px',
                border: '2px solid #e4d8bc',
                backgroundColor: '#fffefb',
                color: '#433223',
                cursor: 'pointer',
                outline: 'none',
                boxShadow: '0 2px 0 #e2d6b9',
              }}
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </Flex>

          {showRestart && (
            <Box
              sx={{
                mt: 3,
                p: '10px 14px',
                borderRadius: '14px',
                backgroundColor: '#eaf7ef',
                border: '1.5px solid #a8d9ba',
              }}
            >
              <Text sx={{
                fontFamily: 'body',
                color: '#1f6447',
                fontWeight: 'bold',
                fontSize: '13px',
              }}>
                {restartMessage}
              </Text>
              {TRANSLATION_DISCLAIMER[selectedLang] && (
                <Text sx={{
                  fontFamily: 'body',
                  color: '#8b7660',
                  fontSize: '11.5px',
                  mt: 1,
                }}>
                  {TRANSLATION_DISCLAIMER[selectedLang]}
                </Text>
              )}
            </Box>
          )}
        </Box>
      </AppModal>
    </>
  );
}

export function OpenSettingsModal() {
  document.getElementById('settings-modal-button')?.click();
}

export default ModalSettings;
