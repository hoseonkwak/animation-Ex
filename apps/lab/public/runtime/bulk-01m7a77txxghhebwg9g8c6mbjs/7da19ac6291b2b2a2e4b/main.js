const screen = document.querySelector('.monitor-content')
document.querySelector('#nextscreen').onclick = () => {
  screen.scrollTop = screen.scrollTop >= 550 ? 0 : screen.scrollTop + 280
}
