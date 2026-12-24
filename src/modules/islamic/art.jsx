/* Pictures for the ways to give (frosted tiles) and the causes (drawn scenes). Decoration only: the name sits beside each one. */
export const GiveArt = ({type, cause}) =>
  type ? (
    <span className="isl-icon" aria-hidden="true">
      <img src={'/islamic-icons/' + type + '.png'} alt="" />
    </span>
  ) : (
    <span className="isl-art" aria-hidden="true">
      <img src={'/masrif/cause-' + cause + '.svg'} alt="" />
    </span>
  )
