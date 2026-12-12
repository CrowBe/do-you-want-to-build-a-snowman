const carrot = (
  <>
    <path d="M38 25Q28 -1 43 6L45 16Q53 -2 58 10L51 18Q66 16 56 24Z" fill="#58b86c" stroke="#29765c" />
    <path d="M9 57Q18 14 33 14Q46 15 50 30Q54 42 14 59Q8 61 9 57" fill="#ff912d" stroke="#c45525" />
    <path d="M20 26L27 31M38 44L32 38M15 42L20 45" stroke="#dc6428" />
    <path d="M28 21L33 19" stroke="#ffe080" />
  </>
);
const hat = (
  <>
    <circle cx="32" cy="9" r="7" fill="white" />
    <path d="M10 44Q10 13 32 13Q54 13 54 44" fill="#e74359" />
    <path d="M20 36Q20 23 29 16M42 36Q42 23 36 16" stroke="#ff8490" fill="none" />
    <rect x="6" y="36" width="52" height="17" rx="7" fill="#ff6978" />
    <path d="M16 42V47M24 42V47M32 42V47M40 42V47M48 42V47" stroke="#c93148" />
  </>
);
const snow = (
  <>
    <circle cx="32" cy="45" r="16" fill="#fff" />
    <path d="M17 27Q32 32 47 27L47 35Q32 39 17 35Z" fill="#ec4863" />
    <circle cx="32" cy="19" r="14" fill="#fff" />
    <path d="M19 16Q28 -7 46 11L48 17Q33 12 19 20Z" fill="#44b6b0" />
    <path d="M26 22v1M37 21v1M32 42v1M32 51v1" />
    <path d="M31 26L42 26L32 30Z" fill="#ff912d" stroke="#d96b2b" strokeWidth="1.6" />
  </>
);
const icons: Record<string, React.ReactNode> = {
  carrot,
  woolHat: hat,
  snow,
  heart: <path d="M32 56C-18 27 15 -7 32 17C49 -7 82 27 32 56" fill="#fff" stroke="none" />,
  ball: (
    <>
      <circle cx="32" cy="33" r="24" fill="#c1e9ff" stroke="#5c99b8" />
      <circle cx="30" cy="30" r="20" fill="white" stroke="none" />
      <path d="M16 27Q18 18 26 16" stroke="#c1e9ff" fill="none" />
    </>
  ),
  branch: <path d="M12 57L29 34L43 9M28 34L55 25M33 24L22 11" fill="none" strokeWidth="7" stroke="#925031" />,
  scarf: (
    <>
      <path d="M34 27L50 22L57 52L42 57Z" fill="#ffa52c" />
      <path d="M8 12Q30 22 51 12Q61 19 54 31Q32 43 9 33Q2 24 8 12Z" fill="#ffca38" />
      <path d="M14 23Q32 31 48 23M43 46L52 43" stroke="#fff2ae" fill="none" />
    </>
  ),
  play: <path d="M16 11Q16 4 23 8L55 27Q62 32 55 37L23 56Q16 60 16 53Z" stroke="none" fill="white" />,
  close: <path d="M17 17L47 47M17 47L47 17" strokeWidth="8" />,
  sound: (
    <>
      <path d="M5 24H16L32 11V53L16 40H5Z" fill="currentColor" />
      <path d="M41 22Q50 32 41 42M49 13Q65 32 49 51" fill="none" strokeWidth="5" />
    </>
  ),
  mute: (
    <>
      <path d="M5 24H16L32 11V53L16 40H5Z" fill="currentColor" />
      <path d="M42 24L57 40M42 40L57 24" strokeWidth="5" />
    </>
  ),
  follow: (
    <g fill="#3286a4" stroke="none" transform="rotate(18 32 32)">
      <ellipse cx="19" cy="30" rx="10" ry="15" />
      <ellipse cx="19" cy="53" rx="8" ry="6" />
      <ellipse cx="44" cy="18" rx="10" ry="15" />
      <ellipse cx="44" cy="41" rx="8" ry="6" />
    </g>
  ),
  skate: (
    <>
      <path d="M16 40V55M42 40V55M6 55H49Q58 55 59 48" fill="none" strokeWidth="4" />
      <path d="M11 8H32L34 23Q39 32 50 32Q58 35 54 44H10Z" fill="white" />
      <path d="M10 9H32V16H10Z" fill="#ec4863" />
      <path d="M26 22H34M28 29L36 27M34 35L40 31" stroke="#3286a4" />
    </>
  ),
  spin: <path d="M51 21A22 22 0 1 0 54 38M51 6V22H34" fill="none" stroke="white" strokeWidth="7" />,
  bucket: (
    <>
      <path d="M10 18H54L48 54H16Z" fill="#54afe7" />
      <ellipse cx="32" cy="18" rx="22" ry="8" fill="#2a76a9" />
      <path d="M10 21Q32 61 54 21" fill="none" />
    </>
  ),
  saucepan: <path d="M6 24H39V29L60 17V25L39 36V47H6Z" fill="#acbed1" />,
  woodenSpoon: (
    <g transform="rotate(30 32 32)" fill="#efb969">
      <rect x="29" y="26" width="6" height="35" rx="3" />
      <ellipse cx="32" cy="18" rx="12" ry="15" />
    </g>
  ),
  broom: (
    <>
      <path d="M25 39L53 7" strokeWidth="6" stroke="#975533" />
      <path d="M5 47L23 29L35 38L24 59Z" fill="#ffc350" />
    </>
  ),
  pineCone: (
    <>
      <ellipse cx="32" cy="31" rx="18" ry="24" fill="#b67649" />
      <path d="M16 23L31 32L47 23M16 35L31 44L47 35" fill="none" stroke="#78412e" />
    </>
  ),
  buttons: (
    <g fill="#455770">
      {[13, 32, 51].map((y) => (
        <circle key={y} cx="32" cy={y} r="7" />
      ))}
    </g>
  ),
  silverButtons: (
    <>
      <circle cx="33" cy="10" r="6" fill="#ffca43" />
      <circle cx="33" cy="52" r="6" fill="#ff9e28" />
      <path d="M10 46Q17 36 17 25A16 16 0 0 1 49 25Q49 36 56 46Z" fill="#ffd443" />
      <path d="M23 29Q23 20 30 19" stroke="white" strokeWidth="5" />
    </>
  ),
  cocoaMug: (
    <>
      <circle cx="46" cy="35" r="13" stroke="#bd3947" strokeWidth="7" />
      <path d="M6 23H44V46Q44 56 25 56Q6 56 6 46Z" fill="#f75862" />
      <ellipse cx="25" cy="23" rx="19" ry="6" fill="#78412e" />
      <path d="M17 41H33M25 33V49" stroke="white" />
    </>
  ),
  tobogganSlat: (
    <g transform="rotate(37 32 32)">
      <rect x="22" y="4" width="20" height="56" rx="6" fill="#f89842" />
      <path d="M23 19H41M23 44H41" stroke="#ffe49d" strokeWidth="6" />
    </g>
  ),
  orchardGarland: (
    <>
      <circle cx="32" cy="32" r="21" stroke="#398357" strokeWidth="12" />
      {[0, 90, 180, 270].map((a) => (
        <circle key={a} cx="32" cy="11" r="7" fill="#ff797b" transform={`rotate(${a} 32 32)`} />
      ))}
    </>
  ),
  ribbonRosette: (
    <>
      <path d="M22 29L14 58L30 51L32 36L44 59L51 54L43 26Z" fill="#ef4468" />
      <circle cx="32" cy="21" r="17" fill="#ff718c" />
      <circle cx="32" cy="21" r="10" fill="#ffd346" />
    </>
  ),
  driftwood: <path d="M12 49L24 35L28 18L39 25L48 8L56 16L44 37L34 39L19 57Z" fill="#cea87c" />,
  littleStick: <path d="M16 53L37 28L41 8M37 28L52 23" stroke="#865032" strokeWidth="6" />,
  winterFlowers: (
    <>
      {[0, 60, 120].map((a) => (
        <ellipse key={a} cx="32" cy="32" rx="10" ry="26" fill="#ff93b7" transform={`rotate(${a} 32 32)`} />
      ))}
      <circle cx="32" cy="32" r="10" fill="#ffcd3c" />
    </>
  ),
};
export function Picture({ name }: { name: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {icons[name] ?? <path d="M32 4L39 23L60 24L44 38L49 58L32 47L15 58L20 38L4 24L25 23Z" fill="#ffce49" />}
    </svg>
  );
}
