const mediaPath = (path) => encodeURI('/' + path);

export const TESTIMONIALS = [
  ["Festive new shop owner review","AQMJw_WxD-oov26HDKut7dviTIoNGRt-rfQVX71IMIJSpEG8se6W-1e3cwTyhyfOaEZnmRytITIMma5mMwqo1v0.mp4","thumbnail/Festive New Shop Owner Review.png"],
  ["3X Sale Ka Raaj","AQMTh8TPjD4Auy9WmoLW_5Su53TkVYEhgJuCcIYa3HmWF8cGzG4NBhRWWrxTrGz4_Nvtj_manHbxAqOG2AqGm41I.mp4","thumbnail/3X Sale Ka Raaj!.png"],
  ["Wholesale buyer story","AQMV3IZn6xdfXk3zVz-vxzXRviLG2Moy1q4EaXhNMd4cmr4R3fDKoZxupZv-UxmGofGe7Ccm7tp4T4kq8euoICln9vl4tW5reCKR-o4.mp4","testimonial_previews/clip-03.webp"],
  ["Retailer conversation","AQMkEDUKA4zpfRAV61-rhxsGiW-FMGqJ5gIYEswa4WCw73NbaAXn_mfyhAqiIbGocRMJdCrlo5T7J3gQI7BojBfCeWbW9Uxf0p_WqS8.mp4","testimonial_previews/clip-04.webp"],
  ["Customer call","AQMqAUK25dEZK5_NSq0xgznC3xInmoKi4HMmu4SwqiwuRTYikO5HEcxLa4NV49gdcAcTKYIvV-kr1Tv6ZWz5inJ3PG2lDAj3WNE8MrE.mp4","testimonial_previews/clip-05.webp"],
  ["Chaman Knit street promotion","AQNkKHNpe-yFNH2VD9Oa34qCcPkjOJEw8WPb9Gwk23tKlt5g903BW-u7HBDOW1fY7R844kb4_0UXuaqNhC59oJx1BQzJMfU59VRaDSQ.mp4","thumbnail/Profit Double_ Chaman Knit Street Promotion.png"],
  ["Wholesale showroom walkthrough","AQO4-wujfEQKHKsF8YmzFV8P69R9XD1OtCgsjk1BFHtKsgOqNBwRS2Dq_6Ic-HWU6NdQ9PpH6-AUj_W-3tUA7Sev79IojCwh6g7I1G8.mp4","thumbnail/ChatGPT Image Sep 23, 2026, 03_56_30 PM.png"],
  ["Dilbagh customer review","AQOBmBTHa2bR3dOMOdR1rAS6v1ZsSDZ5lLZPhPJyjVAMapyD3PcF--oXcQmqUaTwcS7Nl9VCCOCFRZORy7k0jpmRksm8ejH1I_XqHv0.mp4","thumbnail/Dilbagh Customer Ka Review.png"],
  ["Customer visit","AQOGaEqW3edhmoawth5BJaUVhdIhCbhJ0DhwLScP-PdddKhAJM-MZfE1MD2uX1ff5BHes6Kz_NVO6wZW2RsqSGa9PytmDlNg-a0-_uE.mp4","testimonial_previews/clip-09.webp"],
  ["Chaman Knit premium wholesale collection","AQOXR7CexovSdnoO1V5HNnmDFvRmuxGX3UTWmyHAAjbn04o_yoM9pX40ZJgWRMgBMZPuFtklyRCV1ZjKjr983jc.mp4","thumbnail/Chaman Knit Premium Wholesale Collection.png"],
  ["Retailer selecting fabrics","AQOZr9Rj9P2RwtBOLHaTHGFXMxMR3ywJ5HoWtbkDiK_lazGEVv-2JkcLqsvwVKKStGtA7LCdX31ozutQUgMcGX5izfEVNr7TVlth1RI.mp4","thumbnail/ChatGPT Image Sep 29, 2026, 02_26_45 PM.png"],
  ["Customer showroom review","AQPA1jP5kckOQi0ehzIvP7LEoUlVkBGrnhO179dGEi3b9q348jakvVlAYf5ttysRMPuoeoJkYgXhRJmFxzKIKfeu5_x0IV_OWwXFzn4.mp4","testimonial_previews/clip-12.webp"],
  ["Wholesale collection walkthrough","AQPB7y5csp_bwuvhCRbt_P-mlrZFkAtsYF1-WTR7dX3dmjO195hRsIkxNuc5-6xGtLnNxkgB6a6pby-1BCYtzsgk4WBcZx4-CCCIo7A.mp4","testimonial_previews/clip-13.webp"],
  ["50–60 lakh ki bachat","AQPadjtoT1HbE-__r9XBAUNy4L2KwQX919OzFM2DgxNaQtILE49eoUSaUY3oqpZxvmLJ2FH5E4w6_rSmtPNLn74_9VDMevUqkhAmn8g.mp4","thumbnail/ChatGPT Image Sep 13, 2026, 10_22_11 AM.png"],
].map(([title, video, poster]) => ({
  title,
  src: mediaPath(`testimonial_videos/${video}`),
  poster: mediaPath(poster),
}));
