/* Pictures for the ways to give (frosted tiles) and the causes (drawn scenes). Decoration only: the name sits beside each one. */
export const GiveArt = ({type, cause}) => type
  ? <span className="isl-glass" aria-hidden="true">{['light', 'dark'].map(mode => <img key={mode} data-mode={mode} src={'/masrif/give-' + type + '-' + mode + '.svg'} width="56" height="56" alt=""/>)}</span>
  : <span className="isl-art" aria-hidden="true"><img src={'/masrif/cause-' + cause + '.svg'} alt=""/></span>
