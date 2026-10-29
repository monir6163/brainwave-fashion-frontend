"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { Eye, EyeOff } from "lucide-react";
import {
  useForgotPasswordMutation,
  useLoginMutation,
  useResetPasswordMutation,
  useSendOtpMutation,
  useSignUpMutation,
} from "@/redux/api/privateQuery";
import { message } from "antd";
import { useParams, useRouter } from "next/navigation";

const LoginForm = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();
  const token = useParams().token;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm();

  const [resetPass, { isLoading: loginLoading }] = useResetPasswordMutation();

  const onSubmit = async (data) => {
    try {
      await resetPass({
        token: token,
        newPassword: data.password,
      }).unwrap();
        message.success("Password changed successfully");
        router.push("/authentication");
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
          Change Password
        </h2>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">
              New Password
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
                placeholder="Enter your new password"
              />
              <div
                className="absolute right-3 top-2.5 cursor-pointer text-gray-600"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </div>
            </div>
            {errors.password && (
              <p className="mt-1 text-sm text-red-600">
                {errors.password.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loginLoading}
            className="flex w-full justify-center rounded-md bg-cyan-700 px-4 py-2 font-semibold text-white transition duration-200 cursor-pointer hover:bg-cyan-800"
          >
            {loginLoading ? (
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
            ) : (
              "Change Password"
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default LoginForm;
