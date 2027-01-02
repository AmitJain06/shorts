import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { StoryWriterComponent } from './story-writer';

describe('StoryWriterComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StoryWriterComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('should create StoryWriterComponent with language and view toggles', () => {
    const fixture = TestBed.createComponent(StoryWriterComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent).toContain('Story Writer');
    expect(el.textContent).toContain('Story V2 (New)');
    expect(el.textContent).toContain('Story V1 (Madhur)');
    expect(el.textContent).toContain('Read Full Story');
  });
});
