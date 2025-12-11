export function getAvatarUrl(name: string, gender: 'Male' | 'Female' | 'Prefer not to say', customSeed?: string): string {
  const baseUrl = 'https://api.dicebear.com/7.x/avataaars/svg';
  const seed = encodeURIComponent(customSeed || name);
  
  // Customize query parameters based on gender to get visually distinct avatars
  if (gender === 'Male') {
      // Males: Probability of facial hair, generally shorter hair styles
      return `${baseUrl}?seed=${seed}&facialHairProbability=20&top=shortHair,theCaesar,theCaesarSidePart,shortFlat,shortRound,shortWaved,sides,caesar`;
  } else if (gender === 'Female') {
      // Females: No facial hair, generally longer or styled hair
      return `${baseUrl}?seed=${seed}&facialHairProbability=0&top=longHair,bob,curly,curvy,straight,straight2,simple,shaggy,bigHair,bun,fro`;
  } else {
      // Default/Other: Random mix
      return `${baseUrl}?seed=${seed}`;
  }
}