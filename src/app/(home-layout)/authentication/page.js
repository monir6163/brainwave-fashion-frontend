"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { Eye, EyeOff } from "lucide-react";
import {
  useAutoLoginQuery,
  useForgotPasswordMutation,
  useLoginMutation,
  useSendOtpMutation,
  useSignUpMutation,
} from "@/redux/api/privateQuery";
import { message } from "antd";
import { useRouter } from "next/navigation";

const LoginForm = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [sendOtp] = useSendOtpMutation();
  const [forgotPass] = useForgotPasswordMutation();
  const router = useRouter();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm();

  const [login, { isLoading: loginLoading }] = useLoginMutation();
  const [signup, { isLoading: signupLoading }] = useSignUpMutation();

  const handleGetOtp = () => {
    const email = document.querySelector('input[name="email"]').value;
    if (!email) {
      message.error("Please enter your phone number to receive OTP");
      return;
    } else {
      sendOtp({ phone: email });
      message.success("OTP sent to your phone number");
    }
  };

  const handleForgotPassword = async () => {
    const email = document.querySelector('input[name="email"]').value;
    if (!email) {
      message.error("Please enter your phone number to reset password");
      return;
    }
    try {
      forgotPass({ email }).unwrap();
      message.success("Reset password link sent to your phone number");
    } catch (error) {
      message.error("Failed to send reset password link. Please try again.");
      console.error("Error sending reset password link:", error);
    }
  };

  const onSubmit = async (data) => {
    try {
      if (isLogin) {
        const res = await login(data).unwrap();
        localStorage.setItem("accessToken", res.token);
        message.success("Login successful");
      } else {
        const res = await signup(data).unwrap();
        localStorage.setItem("accessToken", res.token);
        message.success("Signup successful");
      }
      window.location.href = "/";
    } catch (err) {
      message.error(
        err?.data?.message || "An error occurred. Please try again."
      );
      console.error("Error:", err);
    }
  };

  return (
    <div className="p-2 bg-white md:p-3 border w-full overflow-hidden rounded-sm border-gray-200 flex justify-center items-center min-h-[calc(100vh-100px)]">
      <div className="w-full rounded md:w-[400px]">
        <h2 className="mb-6 text-center text-2xl font-bold text-cyan-700">
          {isLogin ? "🔐 Sign In to Continue" : "📝 Create Your Account"}
        </h2>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          {!isLogin && (
            <>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Full Name
                </label>
                <input
                  type="text"
                  {...register("name", { required: "Name is required" })}
                  className="w-full rounded-md border px-4 border-gray-300 py-2 focus:outline-none"
                  placeholder="John Doe"
                />
                {errors.name && (
                  <p className="mt-1 text-sm text-red-600">
                    {errors.name.message}
                  </p>
                )}
              </div>
            </>
          )}

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Phone Number
            </label>
            <input
              type="text"
              {...register("email", {
                required: "Phone Number is required",
              })}
              className="w-full rounded-md border px-4 border-gray-300 py-2 focus:outline-none"
              placeholder="Enter phone number"
            />
            {errors.email && (
              <p className="mt-1 text-sm text-red-600">
                {errors.email.message}
              </p>
            )}
          </div>

          {!isLogin && (
            <>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">
                  Address
                </label>
                <input
                  type="text"
                  {...register("address", { required: "Address is required" })}
                  className="w-full rounded-md border px-4 border-gray-300 py-2 focus:outline-none"
                  placeholder="Your Address"
                />
                {errors.address && (
                  <p className="mt-1 text-sm text-red-600">
                    {errors.address.message}
                  </p>
                )}
              </div>
            </>
          )}

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                {...register("password", {
                  required: "Password is required",
                  minLength: {
                    value: 6,
                    message: "Minimum 6 characters",
                  },
                })}
                className="w-full rounded-md border px-4 border-gray-300 py-2 pr-10 focus:outline-none"
                placeholder="Enter password"
              />
              <div
                className="absolute right-3 top-2.5 cursor-pointer text-gray-600"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </div>
            </div>
            {isLogin && (
              <p
                onClick={handleForgotPassword}
                className="mt-1 text-right ms-auto w-fit underline cursor-pointer text-sm text-gray-600"
              >
                Forgot Password
              </p>
            )}
            {errors.password && (
              <p className="mt-1 text-sm text-red-600">
                {errors.password.message}
              </p>
            )}
          </div>

          {!isLogin && (
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                OTP
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  {...register("otp", {
                    required: "OTP is required",
                    pattern: {
                      value: /^[0-9]{4,6}$/,
                      message: "Enter a valid 4-6 digit OTP",
                    },
                  })}
                  className="flex-1 rounded-md border px-4 border-gray-300 py-2 focus:outline-none"
                  placeholder="Enter OTP"
                />
                <button
                  type="button"
                  onClick={handleGetOtp}
                  className="rounded-md bg-cyan-600 px-3 py-2 text-sm text-white hover:bg-cyan-700 transition"
                >
                  Get OTP
                </button>
              </div>
              {errors.otp && (
                <p className="mt-1 text-sm text-red-600">
                  {errors.otp.message}
                </p>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={loginLoading || signupLoading}
            className="flex w-full justify-center rounded-md bg-cyan-700 px-4 py-2 font-semibold text-white transition duration-200 cursor-pointer hover:bg-cyan-800"
          >
            {loginLoading || signupLoading ? (
              <svg
                className="h-5 w-5 animate-spin text-white"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                ></path>
              </svg>
            ) : isLogin ? (
              "Login"
            ) : (
              "Create Account"
            )}
          </button>
        </form>

        <p className="mt-4 text-center text-sm text-gray-600 cursor-pointer">
          {isLogin ? "Don't have an account?" : "Already have an account?"}{" "}
          <button
            onClick={() => {
              setIsLogin(!isLogin);
              setShowPassword(false);
              reset();
            }}
            type="submit"
            className="cursor-pointer font-semibold text-cyan-700"
          >
            {isLogin ? "Sign up" : "Login"}
          </button>
        </p>
      </div>
    </div>
  );
};

export default LoginForm;
