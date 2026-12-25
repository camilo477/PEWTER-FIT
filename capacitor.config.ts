import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'lat.camiska.pewterfit',
  appName: 'Pewter Fit',
  webDir: 'dist',
  // El puente de depuración también registraría el contenido de las copias.
  loggingBehavior: 'none',
  backgroundColor: '#111214',
  server: {
    hostname: 'localhost',
    androidScheme: 'https',
  },
  plugins: {
    SystemBars: {
      style: 'DARK',
      insetsHandling: 'native',
      initialViewportFitValueHint: 'cover',
    },
  },
}

export default config
