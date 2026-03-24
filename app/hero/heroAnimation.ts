"use client";

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function map(value: number, inMin: number, inMax: number, outMin: number, outMax: number) {
  const normalized = (clamp(value, inMin, inMax) - inMin) / (inMax - inMin);
  return outMin + normalized * (outMax - outMin);
}

function easeOutQuart(value: number) {
  return 1 - Math.pow(1 - value, 4);
}

function easeOutCubic(value: number) {
  return 1 - Math.pow(1 - value, 3);
}

export interface HeroAnimationRefs {
  welcomeText: HTMLDivElement | null;
  nameClip: HTMLDivElement | null;
  nameTitle: HTMLHeadingElement | null;
  subtitle: HTMLDivElement | null;
  line: HTMLDivElement | null;
  textGroup: HTMLDivElement | null;
  scrollIndicator: HTMLDivElement | null;
}

export function applyHeroAnimation(progress: number, rawProgress: number, refs: HeroAnimationRefs) {
  const welcomeFade = 1 - clamp(progress / 0.22, 0, 1);
  if (refs.welcomeText) {
    const welcomeY = -clamp(progress / 0.22, 0, 1) * 70;
    refs.welcomeText.style.opacity = String(welcomeFade);
    refs.welcomeText.style.transform = `translate3d(0, ${welcomeY}px, 0)`;
  }

  const nameReveal = easeOutQuart(map(progress, 0.38, 0.7, 0, 1));

  if (refs.nameClip) {
    refs.nameClip.style.transform = `translate3d(0, ${(1 - nameReveal) * 110}%, 0)`;
    refs.nameClip.style.opacity = String(nameReveal);
  }

  if (refs.textGroup) {
    const textY = map(progress, 0.3, 0.95, 0, -45);
    refs.textGroup.style.transform = `translate3d(0, ${textY}px, 0)`;
  }

  if (refs.nameTitle) {
    refs.nameTitle.style.opacity = String(0.82 + nameReveal * 0.18);
  }

  const subtitleReveal = easeOutCubic(map(progress, 0.8, 1, 0, 1));
  if (refs.subtitle) {
    refs.subtitle.style.opacity = String(subtitleReveal);
    refs.subtitle.style.transform = `translate3d(0, ${(1 - subtitleReveal) * 18}px, 0)`;
  }

  if (refs.line) {
    refs.line.style.transform = `scaleX(${subtitleReveal})`;
  }

  if (refs.scrollIndicator) {
    refs.scrollIndicator.style.opacity = String(clamp(1 - rawProgress * 10, 0, 1));
  }
}
