export { parseSegments, sampleSegments, parseMotion3, parseExp3, parsePose3 } from './motion3.js'
export { MotionQueueManager, type MotionUpdateResult } from './motionQueue.js'
export { ExpressionManager } from './expression.js'
export {
  LipSyncDriver,
  analyzeAudioPcm,
  analyzeAudioSpectrum,
  buildLipSyncTimeline,
  type LipSyncSegment,
} from './lipSync.js'
