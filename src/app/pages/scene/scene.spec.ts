import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ScenePageComponent } from './scene';

describe('ScenePageComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ScenePageComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('should create the scene page and render the character', () => {
    const fixture = TestBed.createComponent(ScenePageComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('app-doodle-character')).toBeTruthy();
    expect(el.querySelectorAll('.kf-marker').length).toBeGreaterThan(0);
  });
});
