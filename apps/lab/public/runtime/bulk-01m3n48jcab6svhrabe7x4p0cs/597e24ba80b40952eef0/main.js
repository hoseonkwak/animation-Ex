document
  .querySelectorAll('.socials button')
  .forEach((button) =>
    button.addEventListener(
      'click',
      () =>
        (document.querySelector('#social-status').textContent =
          button.getAttribute('aria-label') + ' 버튼을 선택했습니다.'),
    ),
  )
