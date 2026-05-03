<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Verify Your Email - The Artisanal Archive</title>
    <style>
        body { margin: 0; padding: 0; background-color: #f9f6f0; font-family: 'Helvetica Neue', Arial, sans-serif; }
        .wrapper { max-width: 600px; margin: 40px auto; background: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,.05); border: 1px solid #efeae1; }
        .header { background-color: #3b312b; padding: 40px; text-align: center; }
        .header h1 { color: #f9f6f0; margin: 0; font-size: 26px; font-weight: 300; letter-spacing: 1.5px; text-transform: uppercase; font-family: 'Georgia', serif; }
        .body { padding: 48px 40px; color: #4a423d; font-size: 16px; line-height: 1.8; text-align: center; }
        .body h2 { font-size: 22px; color: #2c2521; margin-top: 0; font-weight: 400; font-family: 'Georgia', serif; }
        .body p { margin: 0 0 20px; }
        .btn-wrap { text-align: center; margin: 40px 0; }
        .btn { display: inline-block; background-color: #9b3f25; color: #ffffff !important; text-decoration: none; padding: 16px 36px; border-radius: 4px; font-size: 15px; font-weight: 600; letter-spacing: 1px; text-transform: uppercase; transition: background-color 0.3s ease; }
        .btn:hover { background-color: #7a3220; }
        .link-text { word-break: break-all; font-size: 13px; color: #9c8a77; background: #fdfcfb; padding: 12px; border-radius: 6px; border: 1px dashed #decbc1; display: inline-block; text-align: left; margin-bottom: 20px;}
        .footer { background-color: #f9f6f0; padding: 30px 40px; text-align: center; font-size: 13px; color: #8e837b; border-top: 1px solid #efeae1; }
        .accent { display: inline-block; width: 40px; height: 2px; background-color: #9b3f25; margin: 20px 0; }
    </style>
</head>
<body>
    <div class="wrapper">
        <div class="header">
            <h1>{{ config('app.name') }}</h1>
        </div>
        <div class="body">
            <h2>Welcome to the Archive, {{ $user->name }}</h2>
            <div class="accent"></div>
            <p>We are thrilled to have you join our community. Before you can fully explore our curated collections, please verify your email address.</p>
            <div class="btn-wrap">
                <a href="{{ $verificationUrl }}" class="btn">Verify Email Address</a>
            </div>
            <p style="font-size: 14px;">This secure link will expire in <strong>60 minutes</strong>.</p>
            
            <p style="font-size: 14px; margin-top: 30px;">If the button above doesn't work, copy and paste this URL into your browser:</p>
            <div class="link-text">{{ $verificationUrl }}</div>
            
            <p style="font-size: 13px; color: #9c8a77; margin-bottom: 0;">If you did not create an account, no action is required.</p>
        </div>
        <div class="footer">
            &copy; {{ date('Y') }} {{ config('app.name') }}. All rights reserved.
        </div>
    </div>
</body>
</html>
