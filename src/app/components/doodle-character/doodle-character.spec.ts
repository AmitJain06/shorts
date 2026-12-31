import { TestBed } from '@angular/core/testing';
import { DoodleCharacterComponent } from './doodle-character';
import { DoodleVideoScript } from '../../models/doodle-script';

describe('DoodleCharacterComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DoodleCharacterComponent],
    }).compileComponents();
  });

  it('should create with default inputs', () => {
    const fixture = TestBed.createComponent(DoodleCharacterComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('svg')).toBeTruthy();
    expect(el.querySelector('.doodle-wrapper.anim-idle')).toBeTruthy();
  });

  it('should switch expression, emblem, and animation class via inputs', () => {
    const fixture = TestBed.createComponent(DoodleCharacterComponent);
    fixture.componentRef.setInput('expression', 'surprised');
    fixture.componentRef.setInput('emblem', 'star');
    fixture.componentRef.setInput('animation', 'jump');
    fixture.componentRef.setInput('flipX', true);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const wrapper = el.querySelector('.doodle-wrapper');
    expect(wrapper?.classList.contains('anim-jump')).toBe(true);
    expect(wrapper?.classList.contains('is-flipped')).toBe(true);
    expect(el.querySelector('#emblem-container polygon')).toBeTruthy();
  });

  it('should pivot spine, head, arms, and legs symmetrically without visible joint circles', () => {
    const fixture = TestBed.createComponent(DoodleCharacterComponent);
    fixture.componentRef.setInput('torsoLean', 6);
    fixture.componentRef.setInput('headTilt', -4);
    fixture.componentRef.setInput('armL', -15);
    fixture.componentRef.setInput('elbowL', -25);
    fixture.componentRef.setInput('wristL', 10);
    fixture.componentRef.setInput('armR', -20);
    fixture.componentRef.setInput('elbowR', -18);
    fixture.componentRef.setInput('wristR', -12);
    fixture.componentRef.setInput('legL', -12);
    fixture.componentRef.setInput('kneeL', 18);
    fixture.componentRef.setInput('ankleL', -8);
    fixture.componentRef.setInput('legR', 12);
    fixture.componentRef.setInput('kneeR', 14);
    fixture.componentRef.setInput('ankleR', 6);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('#spine-pivot')?.getAttribute('transform')).toBe('rotate(6 200 294)');
    expect(el.querySelector('#head-pivot')?.getAttribute('transform')).toBe('rotate(-4 200 199)');
    expect(el.querySelector('#arm-left-pivot')?.getAttribute('transform')).toBe('rotate(-15 198 206)');
    expect(el.querySelector('#arm-left-elbow-pivot')?.getAttribute('transform')).toBe('rotate(-25 176 248)');
    expect(el.querySelector('#arm-left-wrist-pivot')?.getAttribute('transform')).toBe('rotate(10 164 284)');
    expect(el.querySelector('#arm-right-pivot')?.getAttribute('transform')).toBe('rotate(-20 202 206)');
    expect(el.querySelector('#arm-right-elbow-pivot')?.getAttribute('transform')).toBe('rotate(-18 224 248)');
    expect(el.querySelector('#arm-right-wrist-pivot')?.getAttribute('transform')).toBe('rotate(-12 236 284)');
    expect(el.querySelector('#leg-left-pivot')?.getAttribute('transform')).toBe('rotate(-12 185 294)');
    expect(el.querySelector('#leg-left-knee-pivot')?.getAttribute('transform')).toBe('rotate(18 183 350)');
    expect(el.querySelector('#leg-left-ankle-pivot')?.getAttribute('transform')).toBe('rotate(-8 183 402)');
    expect(el.querySelector('#leg-right-pivot')?.getAttribute('transform')).toBe('rotate(12 215 294)');
    expect(el.querySelector('#leg-right-knee-pivot')?.getAttribute('transform')).toBe('rotate(14 217 350)');
    expect(el.querySelector('#leg-right-ankle-pivot')?.getAttribute('transform')).toBe('rotate(6 217 402)');
    expect(el.querySelector('#hair-tufts')).toBeTruthy();
    expect(
      el.querySelectorAll(
        '#arm-left-anim circle, #arm-right-anim circle, #leg-left-anim circle, #leg-right-anim circle',
      ).length,
    ).toBe(0);
  });

  it('should render and interpolate a v2 JSON script with ground-anchored scaling and expressions', () => {
    const script: DoodleVideoScript = {
      version: 2,
      fps: 30,
      stage: { aspectRatio: '16:9', background: 'stage' },
      scenes: [
        {
          id: 's1',
          duration: 1.0,
          start: {
            x: 25,
            y: 78,
            scale: 1.0,
            action: 'walk',
            expression: 'smiling',
            emblem: 'heart',
            speech: 'Hello!',
          },
          keyframes: [
            {
              at: 0.5,
              x: 55,
              scale: 1.3,
              facing: 'left',
              emblem: 'star',
              action: 'sob',
              expression: 'crying',
              speech: 'Big tears!',
              easing: 'linear',
            },
          ],
        },
      ],
    };

    const fixture = TestBed.createComponent(DoodleCharacterComponent);
    fixture.componentRef.setInput('script', script);
    fixture.componentRef.setInput('scriptFrame', 0);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const stage = el.querySelector('.doodle-script-stage');
    const actor = el.querySelector('.doodle-script-actor') as HTMLElement;
    expect(stage?.getAttribute('data-scene-id')).toBe('s1');
    expect(actor.style.left).toBe('25%');
    expect(actor.style.top).toBe('78%');
    expect(el.querySelector('.doodle-ground-shadow')).toBeTruthy();
    expect(el.querySelector('.doodle-speech-bubble')?.textContent?.trim()).toBe('Hello!');

    // Halfway to 0.5s (frame 7 or 8) interpolates x smoothly between 25% and 55%
    fixture.componentRef.setInput('scriptFrame', 8);
    fixture.detectChanges();
    expect(parseFloat(actor.style.left)).toBeGreaterThan(35);
    expect(parseFloat(actor.style.left)).toBeLessThan(48);

    // At frame 15 (0.5s): reaches x=55%, scale=1.3, crying expression, flipped left, star emblem
    fixture.componentRef.setInput('scriptFrame', 15);
    fixture.detectChanges();

    expect(actor.style.left).toBe('55%');
    expect(actor.style.getPropertyValue('--actor-scale').trim()).toBe('1.3');
    expect(el.querySelector('.doodle-wrapper.is-flipped')).toBeTruthy();
    expect(el.querySelector('#emblem-container polygon')).toBeTruthy();
    expect(el.querySelector('.doodle-speech-bubble')?.textContent?.trim()).toBe('Big tears!');
  });

  it('should switch sculpted hand poses automatically by action/pose and via explicit input', () => {
    const fixture = TestBed.createComponent(DoodleCharacterComponent);
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const handL = el.querySelector('#hand-left');
    const handR = el.querySelector('#hand-right');

    // Default neutral stand uses relaxed hands rendered in SVG namespace
    expect(handL?.getAttribute('data-hand-pose')).toBe('relaxed');
    expect(handR?.getAttribute('data-hand-pose')).toBe('relaxed');
    expect(handL?.querySelector('path')?.namespaceURI).toBe('http://www.w3.org/2000/svg');

    // Waving arm angle automatically opens right palm
    fixture.componentRef.setInput('armR', -120);
    fixture.detectChanges();
    expect(handR?.getAttribute('data-hand-pose')).toBe('open');

    // Explicit hand inputs override auto pose
    fixture.componentRef.setInput('handL', 'point');
    fixture.componentRef.setInput('handR', 'thumbsUp');
    fixture.detectChanges();
    expect(handL?.getAttribute('data-hand-pose')).toBe('point');
    expect(handR?.getAttribute('data-hand-pose')).toBe('thumbsUp');
  });

  it('should attach hand-held story props, auto-grip with fist, and render head reaction effects', () => {
    const fixture = TestBed.createComponent(DoodleCharacterComponent);
    fixture.componentRef.setInput('propL', 'water-bucket');
    fixture.componentRef.setInput('propR', 'placard');
    fixture.componentRef.setInput('propText', 'MAX = 49');
    fixture.componentRef.setInput('headEffect', 'lightbulb');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const handL = el.querySelector('#hand-left');
    const handR = el.querySelector('#hand-right');

    expect(handL?.getAttribute('data-prop')).toBe('water-bucket');
    expect(handR?.getAttribute('data-prop')).toBe('placard');
    expect(handL?.getAttribute('data-hand-pose')).toBe('fist');
    expect(handR?.getAttribute('data-hand-pose')).toBe('fist');
    expect(el.querySelector('.doodle-prop-left')).toBeTruthy();
    expect(el.querySelector('.doodle-prop-right')?.textContent).toContain('MAX = 49');
    expect(el.querySelector('#head-effect-layer')?.getAttribute('data-head-effect')).toBe(
      'lightbulb',
    );
    expect(
      el.querySelectorAll('#arm-left-anim circle, #arm-right-anim circle').length,
    ).toBe(0);
  });
});
