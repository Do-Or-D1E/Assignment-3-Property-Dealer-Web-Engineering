import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import dbConnect from '@/lib/mongodb';
import User from '@/models/User';
import { signToken } from '@/lib/auth';
import { validateBody, userValidationSchema } from '@/lib/middleware';

export async function POST(request) {
  try {
    await dbConnect();
    const body = await request.json();
    const validate = validateBody(userValidationSchema);
    const validationErrors = await validate(body);
    if (validationErrors) {
      return NextResponse.json({ error: 'Validation failed', details: validationErrors.errors }, { status: 400 });
    }
    const existingUser = await User.findOne({ email: body.email.toLowerCase() });
    if (existingUser) {
      return NextResponse.json({ error: 'Email already registered' }, { status: 409 });
    }
    const hashedPassword = await bcrypt.hash(body.password, 12);
    const user = await User.create({
      name: body.name,
      email: body.email.toLowerCase(),
      password: hashedPassword,
      role: body.role || 'agent',
      phone: body.phone || '',
    });
    const token = signToken({ id: user._id, email: user.email, role: user.role, name: user.name });
    const response = NextResponse.json({
      success: true,
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
      token,
    }, { status: 201 });
    response.cookies.set('token', token, { httpOnly: true, secure: false, sameSite: 'lax', maxAge: 7 * 24 * 60 * 60, path: '/' });
    return response;
  } catch (error) {
    console.error('Signup error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
