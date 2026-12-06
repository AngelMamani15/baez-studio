import type { ReactElement } from "react"
import {
  Baby,
  Backpack,
  Crown,
  Dumbbell,
  Flame,
  Footprints,
  Gamepad2,
  Gem,
  Gift,
  Glasses,
  Headphones,
  Heart,
  Lamp,
  Moon,
  PawPrint,
  Percent,
  Shirt,
  ShoppingBag,
  Snowflake,
  Sparkles,
  Sun,
  Tag,
  Watch,
} from "lucide-react"

function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
}

type CategoryIconRule = {
  pattern: RegExp
  render: () => ReactElement
}

const RULES: CategoryIconRule[] = [
  {
    pattern: /\b(zapat\w*|calzad\w*|bota\w*|sandali\w*|tenis|sneaker\w*|tacon\w*|mocasin\w*|pantuf\w*)\b/,
    render: () => <Footprints size={18} strokeWidth={1.75} aria-hidden="true" />,
  },
  {
    pattern: /\b(bebe\w*|recien|matern\w*|infantil\w*)\b/,
    render: () => <Baby size={18} strokeWidth={1.75} aria-hidden="true" />,
  },
  {
    pattern: /\b(pijama\w*|dormir|descans\w*|lenceri\w*|noche)\b/,
    render: () => <Moon size={18} strokeWidth={1.75} aria-hidden="true" />,
  },
  {
    pattern: /\b(vestid\w*|gala|fiesta|elegante\w*|ceremoni\w*|novia\w*)\b/,
    render: () => <Sparkles size={18} strokeWidth={1.75} aria-hidden="true" />,
  },
  {
    pattern: /\b(mochil\w*|escolar\w*|colegi\w*|utiles)\b/,
    render: () => <Backpack size={18} strokeWidth={1.75} aria-hidden="true" />,
  },
  {
    pattern: /\b(bolso\w*|carter\w*|billeter\w*|morral\w*|accesori\w*|malet\w*|loncher\w*)\b/,
    render: () => <ShoppingBag size={18} strokeWidth={1.75} aria-hidden="true" />,
  },
  {
    pattern: /\b(lente\w*|gafa\w*|anteojo\w*)\b/,
    render: () => <Glasses size={18} strokeWidth={1.75} aria-hidden="true" />,
  },
  {
    pattern: /\b(reloj\w*|smartwatch)\b/,
    render: () => <Watch size={18} strokeWidth={1.75} aria-hidden="true" />,
  },
  {
    pattern: /\b(joya\w*|joyeri\w*|bisuteri\w*|arete\w*|collar\w*|pulser\w*|anillo\w*|cadena\w*)\b/,
    render: () => <Gem size={18} strokeWidth={1.75} aria-hidden="true" />,
  },
  {
    pattern: /\b(gorr\w*|sombrer\w*|boin\w*|vinch\w*|tiara\w*|coron\w*)\b/,
    render: () => <Crown size={18} strokeWidth={1.75} aria-hidden="true" />,
  },
  {
    pattern: /\b(deport\w*|gym|fitness|running|entren\w*|yoga|futbol|basquet)\b/,
    render: () => <Dumbbell size={18} strokeWidth={1.75} aria-hidden="true" />,
  },
  {
    pattern: /\b(playa|verano|bano|bikini\w*|traje\w* de bano|piscin\w*|swim\w*)\b/,
    render: () => <Sun size={18} strokeWidth={1.75} aria-hidden="true" />,
  },
  {
    pattern: /\b(inviern\w*|abrig\w*|casac\w*|chaquet\w*|chomp\w*|bufand\w*|sweater\w*|saco\w*|poler\w*)\b/,
    render: () => <Snowflake size={18} strokeWidth={1.75} aria-hidden="true" />,
  },
  {
    pattern: /\b(ofert\w*|promo\w*|descuent\w*|liquidacion|rebaj\w*|sale|outlet)\b/,
    render: () => <Percent size={18} strokeWidth={1.75} aria-hidden="true" />,
  },
  {
    pattern: /\b(nuevo\w*|novedad\w*|tendenci\w*|destacad\w*|top|exclusiv\w*)\b/,
    render: () => <Flame size={18} strokeWidth={1.75} aria-hidden="true" />,
  },
  {
    pattern: /\b(regal\w*|pack\w*|combo\w*|kit\w*|set\w*|sorpres\w*)\b/,
    render: () => <Gift size={18} strokeWidth={1.75} aria-hidden="true" />,
  },
  {
    pattern: /\b(bellez\w*|maquillaj\w*|cosmetic\w*|perfum\w*|crema\w*|skincare|cuidado)\b/,
    render: () => <Heart size={18} strokeWidth={1.75} aria-hidden="true" />,
  },
  {
    pattern: /\b(juguet\w*|juego\w*|peluch\w*|munec\w*|gamer)\b/,
    render: () => <Gamepad2 size={18} strokeWidth={1.75} aria-hidden="true" />,
  },
  {
    pattern: /\b(hogar|casa|deco\w*|dormitori\w*|cocin\w*|bano|toall\w*|saban\w*)\b/,
    render: () => <Lamp size={18} strokeWidth={1.75} aria-hidden="true" />,
  },
  {
    pattern: /\b(tecnologi\w*|electronic\w*|audifon\w*|celular\w*|gadget\w*)\b/,
    render: () => <Headphones size={18} strokeWidth={1.75} aria-hidden="true" />,
  },
  {
    pattern: /\b(mascot\w*|perro\w*|gato\w*|pet\w*)\b/,
    render: () => <PawPrint size={18} strokeWidth={1.75} aria-hidden="true" />,
  },
  {
    pattern:
      /\b(ropa|polo\w*|camis\w*|blus\w*|pantalon\w*|jean\w*|short\w*|fald\w*|bermud\w*|buzu?\w*|jogger\w*|conjunt\w*|basico\w*|mujer\w*|hombre\w*|dama\w*|caballer\w*|nina\w*|nino\w*|juvenil\w*|moda|prenda\w*|tops?|bodys?|enteriz\w*|oversize|urbano)\b/,
    render: () => <Shirt size={18} strokeWidth={1.75} aria-hidden="true" />,
  },
]

export function CategoryIcon({ name, slug = "" }: { name: string; slug?: string }) {
  const haystack = normalize(`${name} ${slug.replace(/-/g, " ")}`)
  for (const rule of RULES) {
    if (rule.pattern.test(haystack)) {
      return rule.render()
    }
  }
  return <Tag size={18} strokeWidth={1.75} aria-hidden="true" />
}
