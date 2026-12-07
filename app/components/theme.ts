import {colors} from '../colors'

const shadowColor = "rgba(108, 84, 52, 0.16)"
const acnhFont = '"Hiragino Maru Gothic ProN", "Yuanti SC", "STYuanti-SC", "PingFang SC", "Quicksand", "TTNorms", sans-serif'

// ACNH Nook Catalog aligned theme
export default {
  breakpoints: [
    '40em', '56em', '64em',
  ],

  colors: {
    text: '#5a4634',
    textStrong: '#433223',
    textSecondary: '#8b7660',
    background: '#f7f3e4',
    surface: '#fffdf5',
    overlay: '#f3ecd4',
    line: '#e4d8bc',
    primary: '#3da87a',
    primaryDark: '#2c8a62',
    primaryDeep: '#1f6447',
    secondary: '#2c8a62',
    mint: '#eaf7ef',
    bell: '#f2be42',
    white: '#fffdf5',
    invisible: colors.invisible.cssColor,
  },
  fontSizes: [
    12, 14, 16, 20, 24, 32, 48, 64
  ],
  space: [
    0, 4, 8, 16, 32, 64, 128, 256
  ],
  fonts: {
    body: acnhFont,
    heading: acnhFont,
    monospace: 'monospace'
  },
  fontWeights: {
    body: 600,
    heading: 800,
    bold: 800
  },
  lineHeights: {
    body: 1.5,
    heading: 1.2,
  },

  images: {
    block: {
      display: 'block',
    },
    card: {
      display: 'block',
      width: '100%',
      maxWidth: 300,
      borderRadius: 12,
      aspectRatio: '244 / 209',
      backgroundColor: colors.water.cssColor,
    },
    icon: {
      width: 24,
      height: 24,
    },
  },

  buttons: {
    primary: {
      color: '#fffdf5',
      bg: '#3da87a',
      border: '2px solid #2c8a62',
      borderRadius: 999,
      boxShadow: '0 3px 0 #1f6447',
      fontWeight: 'bold',
      cursor: 'pointer',
      transition: 'transform 170ms cubic-bezier(.34, 1.56, .64, 1), background-color 150ms ease, box-shadow 150ms ease',
      '&:hover': {
        bg: '#44b584',
      },
      '&:active': {
        transform: 'translateY(2px) scale(0.96)',
        boxShadow: '0 1px 0 #1f6447',
      },
    },
    borderless: {
      color: 'text',
      bg: 'invisible',
      borderRadius: 999,
      '&:hover': {
        bg: 'overlay',
      }
    },
    card: {
      color: 'text',
      bg: '#fffdf5',
      border: '2px solid #e4d8bc',
      boxShadow: '0 4px 0 #e2d6b9, 0 6px 16px ' + shadowColor,
      borderRadius: 18,
      cursor: 'pointer',
      transition: 'transform 220ms cubic-bezier(.34, 1.56, .64, 1), box-shadow 180ms ease, border-color 150ms ease',
      '&:hover': {
        borderColor: '#9bd2b7',
        boxShadow: '0 7px 0 #d4c4a2, 0 12px 24px rgba(61, 168, 122, 0.16)',
        transform: 'translateY(-4px) scale(1.03)'
      },
      '&:active': {
        transform: 'translateY(1px) scale(0.97)',
        boxShadow: '0 2px 0 #e2d6b9',
      },
    },
    icon: {
      background: '#fffdf5',
      border: '2px solid #e4d8bc',
      boxShadow: '0 2px 0 #dfd2b5',
      borderRadius: '50%',
      width: '38px',
      height: '38px',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      padding: '0px',
      cursor: 'pointer',
      transition: 'transform 170ms cubic-bezier(.34, 1.56, .64, 1), background-color 150ms ease, border-color 150ms ease',
      '&:hover': {
        backgroundColor: '#eaf7ef',
        borderColor: '#9bd2b7',
        transform: 'scale(1.08)',
      },
      '&:active': {
        transform: 'translateY(1.5px) scale(0.94)',
      },
    },
  },
  text: {
    secondary: {
      color: 'textSecondary',
      fontFamily: 'body',
      fontWeight: 'body',
      lineHeight: 'body',
    },
  },
  styles: {
    root: {
      fontFamily: 'body',
      fontWeight: 'body',
      userSelect: 'none',
      fontVariantLigatures: 'no-common-ligatures',
    },
    h1: {
      color: 'textStrong',
      fontFamily: 'heading',
      lineHeight: 'heading',
      fontWeight: 'heading',
      fontSize: 5
    },
    h2: {
      color: 'textStrong',
      fontFamily: 'heading',
      lineHeight: 'heading',
      fontWeight: 'heading',
      fontSize: 4
    },
    h3: {
      color: 'textStrong',
      fontFamily: 'heading',
      lineHeight: 'heading',
      fontWeight: 'heading',
      fontSize: 3
    },
    h4: {
      color: 'textStrong',
      fontFamily: 'heading',
      lineHeight: 'heading',
      fontWeight: 'heading',
      fontSize: 2
    },
    h5: {
      color: 'textStrong',
      fontFamily: 'heading',
      lineHeight: 'heading',
      fontWeight: 'heading',
      fontSize: 1
    },
    h6: {
      color: 'textStrong',
      fontFamily: 'heading',
      lineHeight: 'heading',
      fontWeight: 'heading',
      fontSize: 0
    },
    p: {
      color: 'text',
      fontFamily: 'body',
      fontWeight: 'body',
      lineHeight: 'body',
    },
    img: {
      display: 'block',
    },
  },
}
