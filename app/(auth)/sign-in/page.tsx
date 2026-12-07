import React from "react";
import Link from "next/link";
import type { Metadata } from "next";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldSet,
} from "@/components/ui/field";
import { MergeLensMark } from "@/components/brand/mergelens-logo";
import { GithubSignInForm } from "@/features/auth/components/github-sign-in-form";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to MergeLens with your GitHub account.",
};

type SignInPageProps = {
  searchParams: Promise<{ callbackUrl?: string }>;
};

const SignInPage = async ({ searchParams }: SignInPageProps) => {
  const { callbackUrl } = await searchParams;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-center gap-3 text-center">
        <MergeLensMark className="size-8" />
        <span className="text-sm font-semibold tracking-tight">
          Merge<span className="text-primary">Lens</span>
        </span>
      </div>

      <Card>
        <CardHeader className="text-center">
          <CardTitle className="text-base">Sign in to MergeLens</CardTitle>
          <CardDescription>
            Connect your GitHub account to start reviewing pull requests.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FieldSet>
            <FieldGroup>
              <Field>
                <GithubSignInForm callbackUrl={callbackUrl} />
                <FieldDescription className="text-center">
                  We only request the permissions needed to identify your
                  account. You can revoke access anytime from GitHub settings.
                </FieldDescription>
              </Field>
            </FieldGroup>
          </FieldSet>
        </CardContent>
      </Card>

      <p className="text-center text-xs text-muted-foreground">
        <Link
          href="/"
          className="rounded-sm outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          Back to home
        </Link>
      </p>
    </div>
  );
};

export default SignInPage;
