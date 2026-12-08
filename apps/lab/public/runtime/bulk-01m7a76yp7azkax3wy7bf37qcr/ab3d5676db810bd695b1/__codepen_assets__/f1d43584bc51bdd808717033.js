(()=>{const loops=new Map();globalThis.CP={shouldStopExecution(id){const now=performance.now();let state=loops.get(id);if(!state){state={start:now,count:0};loops.set(id,state)}if(++state.count>1000000||now-state.start>250)throw new Error('LOOP_TIME_LIMIT_EXCEEDED');return false},exitedLoop(id){loops.delete(id)}}})();

$('body').append('<link rel="stylesheet" rel="text/css" href="https://fonts.googleapis.com/icon?family=Roboto:400,100,300,500,700,900|RobotoDraft:400,100,300,500,700,900|Material+Icons"><link rel="stylesheet" rel="text/css" href="/runtime/bulk-01m7a76yp7azkax3wy7bf37qcr/ab3d5676db810bd695b1/__observed_assets__/4cd6a5800c8e1cd82ab7c5da23c9d2ef47ca701256f978e77c5dfebf1a5355fb.css">');
$(document).ready(function () {
  $('body').append('<div class="body"><div class="cp-overlay"></div><a href="#" data-ripple="true" data-ripple-color="#FFFFFF" class="cp-fab"><i class="material-icons">keyboard_arrow_up</i></a> <div class="cp-panel"> <div class="cp-container"> <div class="cp-row"> <div class="cp-col-1"> <div class="cp-card"> <div class="cp-card-preview"> <iframe src="https://s.codepen.io/andytran/debug/RPBdgM"></iframe> </div> <div class="cp-card-header"> <div class="cp-card-thumbnail"><img src="https://s3-us-west-2.amazonaws.com/s.cdpn.io/169963/profile/profile-80_13.jpg"/></div> <div class="cp-card-title"><a href="https://codepen.io/andytran/pen/RPBdgM">Material Login Form</a><span>by <a href="https://codepen.io/andytran/">Andy Tran</a></span></div> </div> </div> </div> <div class="cp-col-1"> <div class="cp-card"> <div class="cp-card-preview"> <iframe src="https://codepen.io/andytran/debug/BNjymy"></iframe> </div> <div class="cp-card-header"> <div class="cp-card-thumbnail"><img src="https://s3-us-west-2.amazonaws.com/s.cdpn.io/169963/profile/profile-80_13.jpg"/></div> <div class="cp-card-title"><a href="https://codepen.io/andytran/pen/BNjymy">Article News Card</a><span>by <a href="https://codepen.io/andytran/">Andy Tran</a></span></div> </div> </div> </div> <div class="cp-col-1"> <div class="cp-card"> <div class="cp-card-preview"> <iframe src="https://codepen.io/andytran/debug/GpyKLM"></iframe> </div> <div class="cp-card-header"> <div class="cp-card-thumbnail"><img src="https://s3-us-west-2.amazonaws.com/s.cdpn.io/169963/profile/profile-80_13.jpg"/></div> <div class="cp-card-title"><a href="https://codepen.io/andytran/pen/GpyKLM">Account Login Modal</a><span>by <a href="https://codepen.io/andytran/">Andy Tran</a></span></div> </div> </div> </div> </div> </div> </div></div>');

  /* FAB Toggle */
  $('.cp-fab').on('click', function () {
    $(this).toggleClass('toggled');
    $('.cp-panel').toggleClass('toggled');
    $('.cp-overlay').fadeToggle(300);
  });

  $('[data-ripple="true"]').on('click', function (e) {
    e.preventDefault();

    var $div = $('<div class="ripple">'),
    btnOffset = $(this).offset(),
    xPos = e.pageX - btnOffset.left,
    yPos = e.pageY - btnOffset.top,
    $ripple = $(".ripple");

    $ripple.css("height", $(this).height());
    $ripple.css("width", $(this).height());

    $div.css({
      top: yPos - $ripple.height() / 2,
      left: xPos - $ripple.width() / 2,
      background: $(this).data("ripple-color") }).
    appendTo($(this));

    window.setTimeout(function () {
      $div.remove();
    }, 2000);
  });
});
//# sourceURL=pen.js
  