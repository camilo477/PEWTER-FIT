import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core'
import type { CardioResult } from './cardio'

export interface Access {
  location: 'prompt' | 'denied' | 'blocked' | 'approximate' | 'precise'
  gps: boolean
  notifications: boolean
  askNotifications: boolean
}

export interface NativeRoute extends CardioResult {
  status: 'running' | 'paused' | 'pending'
  signal: boolean
  interrupted?: boolean
}

export interface TrackingState {
  route?: NativeRoute
  access?: Access
}

interface CardioPlugin {
  getAccess(): Promise<Access>
  requestAccess(): Promise<Access>
  openSettings(options: { gps: boolean }): Promise<void>
  startTracking(options: Pick<CardioResult, 'date' | 'exerciseId' | 'activityType'>): Promise<void>
  getTrackingState(): Promise<TrackingState>
  control(options: { id: string; action: 'pause' | 'resume' | 'finish' | 'acknowledge' }): Promise<void>
  addListener(event: 'openRoute', listener: () => void): Promise<PluginListenerHandle>
}

export const nativeCardio = Capacitor.getPlatform() === 'android' ? registerPlugin<CardioPlugin>('Cardio') : undefined
