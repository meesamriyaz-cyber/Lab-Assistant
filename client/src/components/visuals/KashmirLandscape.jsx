import ChinarLeaf from './ChinarLeaf.jsx';
import { uiConfig } from '../../config/ui.js';

export default function KashmirLandscape({ variant = 'dashboard' }) {
  const { landscapeAlt, landscapeImage, landscapeLabel } = uiConfig.brand.visuals;

  return (
    <figure className={`kashmir-landscape kashmir-landscape-${variant}`}>
      <img src={landscapeImage} alt={landscapeAlt} />
      <figcaption className="landscape-caption">
        <ChinarLeaf />
        <span>{landscapeLabel}</span>
      </figcaption>
    </figure>
  );
}
