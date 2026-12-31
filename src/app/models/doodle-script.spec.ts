import {
  DoodleVideoScript,
  evaluateSceneFrame,
  evaluateVideoAtFrame,
  evaluateVideoAtTimeMs,
  getTotalFrames,
  validateDoodleVideoScript,
} from './doodle-script';

describe('doodle-script v2 animation engine', () => {
  const walkCryGrowScript: DoodleVideoScript = {
    version: 2,
    fps: 60,
    stage: {
      aspectRatio: '16:9',
      background: 'stage',
    },
    character: {
      emblem: 'heart',
      strokeScale: 1,
    },
    scenes: [
      {
        id: 'walk-smiling',
        duration: 2.0,
        start: {
          x: 20,
          y: 78,
          scale: 1.0,
          facing: 'right',
          pose: 'neutral',
          action: { type: 'walk', cadence: 1.05, intensity: 1.0 },
          expression: 'smiling',
          look: { x: 0.45, y: 0 },
        },
        keyframes: [
          { at: 1.65, x: 52, easing: 'easeInOut' },
          { at: 1.72, action: 'idle', pose: 'sad', expression: 'teary', easing: 'easeInOut' },
          { at: 2.0, pose: 'grief', easing: 'easeInOut' },
        ],
      },
      {
        id: 'cry-and-grow',
        duration: 2.0,
        start: {
          x: 52,
          y: 78,
          scale: 1.0,
          facing: 'right',
          pose: 'grief',
          action: { type: 'sob', cadence: 1.15, intensity: 1.0 },
          expression: 'crying',
        },
        keyframes: [
          { at: 0.26, scale: 0.96, squash: -0.05, pose: 'cryingHandsUp', easing: 'easeInOut' },
          { at: 1.38, scale: 1.3, squash: 0.02, easing: 'easeOutBack' },
          { at: 2.0, scale: 1.3, squash: 0, easing: 'easeOut' },
        ],
      },
    ],
  };

  it('interpolates x smoothly every frame and couples biomechanical walk gait to velocity', () => {
    expect(getTotalFrames(walkCryGrowScript)).toBe(240);

    const f0 = evaluateVideoAtFrame(walkCryGrowScript, 0);
    const f30 = evaluateVideoAtFrame(walkCryGrowScript, 30); // 0.5s mid-walk
    const f60 = evaluateVideoAtFrame(walkCryGrowScript, 60); // 1.0s peak-walk
    const f105 = evaluateVideoAtFrame(walkCryGrowScript, 105); // 1.75s stopped

    expect(f30.state.x).toBeGreaterThan(f0.state.x);
    expect(f60.state.x).toBeGreaterThan(f30.state.x);
    expect(f105.state.x).toBeCloseTo(52, 1);

    // Mid-walk has active hip swing, forward torso lean, and non-negative anatomical knee flexion
    expect(f30.state.joints.torsoLean).toBeGreaterThan(1.5);
    expect(f30.state.joints.kneeL).toBeGreaterThanOrEqual(0);
    expect(f30.state.joints.kneeR).toBeGreaterThanOrEqual(0);
    expect(
      Math.abs(f30.state.joints.legL) + Math.abs(f30.state.joints.legR),
    ).toBeGreaterThan(10);

    // Once stopped at 1.75s, expression transitions to teary and legs settle cleanly
    expect(f105.state.expression).toBe('teary');
  });

  it('applies anticipation crouch and grows +30% smoothly in scene 2 while keeping ground y anchored', () => {
    // Scene 2 starts at global frame 120 (2.0s)
    const anticipation = evaluateVideoAtTimeMs(walkCryGrowScript, 2260); // 2.26s
    expect(anticipation.sceneId).toBe('cry-and-grow');
    expect(anticipation.state.scale).toBeLessThan(1.0);
    expect(anticipation.state.expression).toBe('crying');
    expect(anticipation.state.y).toBe(78);

    // Final frame settles at exact +30% scale (1.30) with feet locked at y = 78
    const endFrame = evaluateVideoAtFrame(walkCryGrowScript, 239);
    expect(endFrame.state.scale).toBeCloseTo(1.3, 2);
    expect(endFrame.state.y).toBe(78);
    expect(endFrame.state.tearPhase).toBeGreaterThan(0);
  });

  it('remains backward-compatible with explicit step/delta frames', () => {
    const legacyScript: DoodleVideoScript = {
      fps: 30,
      scenes: [
        {
          id: 'step-test',
          durationFrames: 30,
          start: { x: 20, y: 75, expression: 'happy' },
          frames: [
            { frame: 10, x: 35, expression: 'excited', limbs: { armR: -25 } },
            { frame: 11, mode: 'delta', x: 5, limbs: { armR: -5 } },
          ],
        },
      ],
    };

    const f9 = evaluateSceneFrame(legacyScript.scenes[0], 9);
    expect(f9.x).toBe(20);
    expect(f9.expression).toBe('happy');

    const f10 = evaluateSceneFrame(legacyScript.scenes[0], 10);
    expect(f10.x).toBe(35);
    expect(f10.limbs.armR).toBe(-25);

    const f11 = evaluateSceneFrame(legacyScript.scenes[0], 11);
    expect(f11.x).toBe(40);
    expect(f11.limbs.armR).toBe(-30);
  });

  it('validates v2 keyframes (`at` or `frame`) and rejects malformed scripts', () => {
    expect(validateDoodleVideoScript(walkCryGrowScript)).toEqual({
      valid: true,
      errors: [],
    });

    const invalid = validateDoodleVideoScript({
      fps: 30,
      scenes: [{ start: { x: 10, y: 50 }, keyframes: [{}] }],
    });
    expect(invalid.valid).toBe(false);
    expect(invalid.errors.length).toBeGreaterThan(0);
  });
});
